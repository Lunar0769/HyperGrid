// HyperPoly rules. State is plain JSON; `apply` validates, then mutates it.
const { BOARD, GROUPS, groupOf, CHANCE, CHEST } = require('./board')
const { GameError, rand, shuffle } = require('../util')

const need = (ok, message) => { if (!ok) throw new GameError(message) }
const RAIL_RENT = [25, 50, 100, 200]

function createGame(names, { rounds = 30 } = {}) {
  const tiles = {}
  BOARD.forEach((t, pos) => { if (t.price) tiles[pos] = { owner: null, houses: 0, mortgaged: false } })
  const state = {
    players: names.map((name, seat) => ({ seat, name, cash: 1500, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, out: false })),
    tiles,
    turn: 0, round: 1, maxRounds: rounds,
    rolled: false, doubles: 0, dice: null, rollId: 0,
    offer: null, auction: null, trade: null, debts: [],
    tradesThisTurn: 0, tradeCooldown: {},
    housesLeft: 32, hotelsLeft: 12,
    chance: shuffle(CHANCE.map((_, i) => i)), chest: shuffle(CHEST.map((_, i) => i)),
    lastCard: null, log: [], logId: 0,
    phase: 'roll', ranking: null
  }
  log(state, 'Game on. Everyone starts with $1500.')
  return state
}

function log(state, text, seat = null) {
  state.log.push({ id: ++state.logId, text, seat })
  if (state.log.length > 40) state.log.shift()
}

// ── Queries ─────────────────────────────────────────────────────────────────
const ownsSet = (state, seat, pos) => groupOf(pos).every((p) => state.tiles[p].owner === seat)
const groupHasHouses = (state, pos) => groupOf(pos).some((p) => state.tiles[p].houses > 0)
const ownedBy = (state, seat) => Object.keys(state.tiles).map(Number).filter((p) => state.tiles[p].owner === seat)
const mortgageValue = (pos) => BOARD[pos].price / 2
const unmortgageCost = (pos) => Math.ceil(mortgageValue(pos) * 1.1)

function rentFor(state, pos, { diceTotal = 7, doubleRail = false, tenTimes = false } = {}) {
  const tile = state.tiles[pos]
  const def = BOARD[pos]
  if (!tile || tile.owner === null || tile.mortgaged) return 0
  if (def.type === 'street') {
    if (tile.houses > 0) return def.rents[tile.houses]
    return def.rents[0] * (ownsSet(state, tile.owner, pos) ? 2 : 1)
  }
  const count = groupOf(pos).filter((p) => state.tiles[p].owner === tile.owner).length
  if (def.type === 'rail') return RAIL_RENT[count - 1] * (doubleRail ? 2 : 1)
  return diceTotal * (tenTimes || count === 2 ? 10 : 4)
}

function netWorth(state, seat) {
  return ownedBy(state, seat).reduce((sum, pos) => {
    const t = state.tiles[pos]
    return sum + (t.mortgaged ? mortgageValue(pos) : BOARD[pos].price) + t.houses * (BOARD[pos].houseCost || 0)
  }, state.players[seat].cash)
}

/** Cash the player could still raise by selling houses and mortgaging. */
function raisable(state, seat) {
  return ownedBy(state, seat).reduce((sum, pos) => {
    const t = state.tiles[pos]
    return sum + (t.mortgaged ? 0 : mortgageValue(pos)) + t.houses * ((BOARD[pos].houseCost || 0) / 2)
  }, 0)
}

function canBuild(state, seat, pos) {
  const def = BOARD[pos]
  const tile = state.tiles[pos]
  if (!def || def.type !== 'street' || tile.owner !== seat || !ownsSet(state, seat, pos)) return false
  const group = groupOf(pos)
  if (group.some((p) => state.tiles[p].mortgaged) || tile.houses >= 5) return false
  if (tile.houses > Math.min(...group.map((p) => state.tiles[p].houses))) return false
  if (tile.houses === 4 ? state.hotelsLeft < 1 : state.housesLeft < 1) return false
  return state.players[seat].cash >= def.houseCost
}

function canSell(state, seat, pos) {
  const tile = state.tiles[pos]
  if (!tile || tile.owner !== seat || tile.houses < 1) return false
  return tile.houses >= Math.max(...groupOf(pos).map((p) => state.tiles[p].houses))
}

const canMortgage = (state, seat, pos) =>
  !!state.tiles[pos] && state.tiles[pos].owner === seat && !state.tiles[pos].mortgaged && !groupHasHouses(state, pos)

const canUnmortgage = (state, seat, pos) =>
  !!state.tiles[pos] && state.tiles[pos].owner === seat && state.tiles[pos].mortgaged && state.players[seat].cash >= unmortgageCost(pos)

const canTradeTile = (state, seat, pos) => !!state.tiles[pos] && state.tiles[pos].owner === seat && !groupHasHouses(state, pos)

/** Seat that has to act next, or null when the game is over. */
function actor(state) {
  switch (state.phase) {
    case 'over': return null
    case 'debt': return state.debts[0].from
    case 'trade': return state.trade.to
    case 'auction': return state.auction.active[state.auction.at]
    default: return state.turn
  }
}

// ── Money ───────────────────────────────────────────────────────────────────
function charge(state, from, to, amount) {
  if (amount > 0) state.debts.push({ from, to, amount })
}

function bankrupt(state, seat, creditor) {
  const player = state.players[seat]
  for (const pos of ownedBy(state, seat)) {
    const tile = state.tiles[pos]
    if (tile.houses) {
      player.cash += tile.houses * (BOARD[pos].houseCost / 2)
      if (tile.houses === 5) state.hotelsLeft++
      else state.housesLeft += tile.houses
      tile.houses = 0
    }
    tile.owner = creditor
    if (creditor === null) tile.mortgaged = false
  }
  if (creditor !== null) {
    state.players[creditor].cash += Math.max(0, player.cash)
    state.players[creditor].jailCards += player.jailCards
  }
  Object.assign(player, { cash: 0, jailCards: 0, out: true, inJail: false })
  state.debts = state.debts.filter((d) => d.from !== seat)
  state.debts.forEach((d) => { if (d.to === seat) d.to = null })
  log(state, `${player.name} is bankrupt${creditor !== null ? ` and hands everything to ${state.players[creditor].name}` : ''}.`, seat)
}

function finish(state) {
  state.phase = 'over'
  state.debts = []
  state.offer = state.auction = state.trade = null
  state.ranking = state.players
    .map((p) => ({ seat: p.seat, name: p.name, worth: p.out ? 0 : netWorth(state, p.seat), out: p.out }))
    .sort((a, b) => a.out - b.out || b.worth - a.worth)
  log(state, `${state.ranking[0].name} wins the game!`, state.ranking[0].seat)
}

function nextTurn(state) {
  let next = state.turn
  do {
    next = (next + 1) % state.players.length
    if (next === 0) state.round++
  } while (state.players[next].out)
  Object.assign(state, { turn: next, rolled: false, doubles: 0, offer: null, tradesThisTurn: 0, lastCard: null })
  if (state.maxRounds && state.round > state.maxRounds) finish(state)
}

/** Settle what can be settled, then derive the phase from what is pending. */
function refresh(state) {
  if (state.phase === 'over') return
  while (state.debts.length) {
    const { from, to, amount } = state.debts[0]
    const payer = state.players[from]
    if (payer.cash >= amount) {
      payer.cash -= amount
      if (to !== null) state.players[to].cash += amount
      state.debts.shift()
    } else if (payer.cash + raisable(state, from) < amount) {
      bankrupt(state, from, to)
    } else break
  }
  if (state.players.filter((p) => !p.out).length < 2) return finish(state)
  if (state.players[state.turn].out && !state.debts.length) {
    nextTurn(state)
    if (state.phase === 'over') return
  }
  state.phase = state.debts.length ? 'debt'
    : state.trade ? 'trade'
    : state.auction ? 'auction'
    : state.offer !== null ? 'buy'
    : state.rolled ? 'manage' : 'roll'
}

// ── Movement ────────────────────────────────────────────────────────────────
function jail(state, player) {
  Object.assign(player, { pos: 10, inJail: true, jailTurns: 0 })
  state.rolled = true
  state.doubles = 0
  log(state, `${player.name} goes to jail.`, player.seat)
}

function moveTo(state, player, pos, rentOptions) {
  if (pos < player.pos) {
    player.cash += 200
    log(state, `${player.name} passes GO and collects $200.`, player.seat)
  }
  player.pos = pos
  land(state, player, rentOptions)
}

function land(state, player, rentOptions = {}) {
  const def = BOARD[player.pos]
  const tile = state.tiles[player.pos]
  if (tile) {
    if (tile.owner === null) state.offer = player.pos
    else if (tile.owner !== player.seat && !tile.mortgaged) {
      const rent = rentFor(state, player.pos, { diceTotal: state.dice[0] + state.dice[1], ...rentOptions })
      log(state, `${player.name} owes ${state.players[tile.owner].name} $${rent} rent for ${def.name}.`, player.seat)
      charge(state, player.seat, tile.owner, rent)
    }
  } else if (def.type === 'tax') {
    log(state, `${player.name} pays $${def.amount} ${def.name.toLowerCase()}.`, player.seat)
    charge(state, player.seat, null, def.amount)
  } else if (def.type === 'gotojail') jail(state, player)
  else if (def.type === 'chance' || def.type === 'chest') drawCard(state, player, def.type)
}

function drawCard(state, player, deck) {
  const cards = deck === 'chance' ? CHANCE : CHEST
  const index = state[deck].shift()
  const card = cards[index]
  if (card.jailCard) player.jailCards++ // goes back in the deck when it is used
  else state[deck].push(index)
  if (!state[deck].length) state[deck] = shuffle(cards.map((_, i) => i))
  state.lastCard = { deck, text: card.text, seat: player.seat }
  log(state, `${player.name} draws: ${card.text}`, player.seat)

  if (card.to !== undefined) moveTo(state, player, card.to)
  else if (card.nearest) {
    const spots = GROUPS[card.nearest]
    const target = spots.find((p) => p > player.pos) ?? spots[0]
    moveTo(state, player, target, card.nearest === 'rail' ? { doubleRail: true } : { tenTimes: true })
  } else if (card.back) {
    player.pos -= card.back
    land(state, player)
  } else if (card.jail) jail(state, player)
  else if (card.cash > 0) player.cash += card.cash
  else if (card.cash < 0) charge(state, player.seat, null, -card.cash)
  else if (card.each) {
    for (const other of state.players) {
      if (other.out || other.seat === player.seat) continue
      if (card.each > 0) charge(state, other.seat, player.seat, card.each)
      else charge(state, player.seat, other.seat, -card.each)
    }
  } else if (card.repairs) {
    const cost = ownedBy(state, player.seat).reduce((sum, pos) => {
      const h = state.tiles[pos].houses
      return sum + (h === 5 ? card.repairs[1] : h * card.repairs[0])
    }, 0)
    charge(state, player.seat, null, cost)
  }
}

function roll(state, player, roller) {
  const dice = roller ? roller() : [rand(6) + 1, rand(6) + 1]
  const total = dice[0] + dice[1]
  const isDouble = dice[0] === dice[1]
  state.dice = dice
  state.rollId++
  state.lastCard = null
  state.rolled = true
  log(state, `${player.name} rolls ${dice[0]} + ${dice[1]}${isDouble ? ' - doubles!' : '.'}`, player.seat)

  if (player.inJail) {
    if (!isDouble && ++player.jailTurns < 3) return
    if (!isDouble) {
      log(state, `${player.name} must pay the $50 fine.`, player.seat)
      charge(state, player.seat, null, 50)
    }
    player.inJail = false
    player.jailTurns = 0
  } else if (isDouble) {
    if (++state.doubles === 3) {
      log(state, 'Three doubles in a row!', player.seat)
      return jail(state, player)
    }
    state.rolled = false // roll again once this move is resolved
  }
  moveTo(state, player, (player.pos + total) % 40)
}

// ── Auctions ────────────────────────────────────────────────────────────────
function give(state, seat, pos) { state.tiles[pos].owner = seat }

function auctionStep(state) {
  const a = state.auction
  if (a.active.length === 0 || (a.active.length === 1 && a.bidder === a.active[0])) {
    if (a.bidder === null) log(state, `Nobody bids. ${BOARD[a.pos].name} stays with the bank.`)
    else {
      state.players[a.bidder].cash -= a.bid
      give(state, a.bidder, a.pos)
      log(state, `${state.players[a.bidder].name} wins ${BOARD[a.pos].name} for $${a.bid}.`, a.bidder)
    }
    state.auction = null
  } else a.at %= a.active.length
}

// ── Trades ──────────────────────────────────────────────────────────────────
function checkTrade(state, t) {
  const from = state.players[t.from]
  const to = state.players[t.to]
  need(to && !to.out && t.to !== t.from, 'Pick another player to trade with.')
  need(t.give.length + t.get.length > 0, 'Add at least one property to the trade.')
  need(t.give.every((p) => canTradeTile(state, t.from, p)) && t.get.every((p) => canTradeTile(state, t.to, p)),
    'Sell the houses in that color first.')
  need(from.cash >= t.giveCash && to.cash >= t.getCash, 'Not enough cash for that trade.')
}

const cleanList = (v) => [...new Set((Array.isArray(v) ? v : []).filter(Number.isInteger))].slice(0, 28)
const cleanCash = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

// ── Entry point ─────────────────────────────────────────────────────────────
function apply(state, seat, type, data = {}, roller) {
  need(state.phase !== 'over', 'The game is over.')
  const player = state.players[seat]
  const pos = data.pos
  const mine = actor(state) === seat
  const myTurn = mine && (state.phase === 'roll' || state.phase === 'manage')
  const inDebt = mine && state.phase === 'debt'

  switch (type) {
    case 'roll':
      need(mine && state.phase === 'roll', 'You cannot roll right now.')
      roll(state, player, roller)
      break
    case 'payJail':
      need(mine && state.phase === 'roll' && player.inJail, 'You are not in jail.')
      need(player.cash >= 50, 'You need $50.')
      player.cash -= 50
      Object.assign(player, { inJail: false, jailTurns: 0 })
      log(state, `${player.name} pays $50 to leave jail.`, seat)
      break
    case 'jailCard':
      need(mine && state.phase === 'roll' && player.inJail && player.jailCards > 0, 'You have no card to use.')
      player.jailCards--
      Object.assign(player, { inJail: false, jailTurns: 0 })
      log(state, `${player.name} uses a Get Out of Jail Free card.`, seat)
      break
    case 'buy': {
      need(mine && state.phase === 'buy', 'There is nothing to buy.')
      const def = BOARD[state.offer]
      need(player.cash >= def.price, 'You cannot afford that.')
      player.cash -= def.price
      give(state, seat, state.offer)
      log(state, `${player.name} buys ${def.name} for $${def.price}.`, seat)
      state.offer = null
      break
    }
    case 'decline': {
      need(mine && state.phase === 'buy', 'There is nothing to decline.')
      const n = state.players.length
      const order = state.players.map((_, i) => (seat + 1 + i) % n).filter((s) => !state.players[s].out && state.players[s].cash > 0)
      state.auction = { pos: state.offer, bid: 0, bidder: null, active: order, at: 0 }
      log(state, `${BOARD[state.offer].name} goes to auction.`)
      state.offer = null
      auctionStep(state)
      break
    }
    case 'bid': {
      need(mine && state.phase === 'auction', 'It is not your turn to bid.')
      const a = state.auction
      need(Number.isInteger(data.amount) && data.amount > a.bid, `Bid more than $${a.bid}.`)
      need(data.amount <= player.cash, 'You cannot afford that bid.')
      a.bid = data.amount
      a.bidder = seat
      a.at++
      log(state, `${player.name} bids $${a.bid}.`, seat)
      auctionStep(state)
      break
    }
    case 'pass': {
      need(mine && state.phase === 'auction', 'It is not your turn to bid.')
      state.auction.active.splice(state.auction.at, 1)
      auctionStep(state)
      break
    }
    case 'build': {
      need(myTurn, 'Build on your own turn.')
      need(canBuild(state, seat, pos), 'You cannot build there.')
      const tile = state.tiles[pos]
      player.cash -= BOARD[pos].houseCost
      tile.houses++
      if (tile.houses === 5) { state.hotelsLeft--; state.housesLeft += 4 } else state.housesLeft--
      log(state, `${player.name} builds a ${tile.houses === 5 ? 'hotel' : 'house'} on ${BOARD[pos].name}.`, seat)
      break
    }
    case 'sell': {
      need(myTurn || inDebt, 'Sell on your own turn.')
      need(canSell(state, seat, pos), 'Sell evenly across the set.')
      const tile = state.tiles[pos]
      // In a housing shortage a hotel cannot become four houses, so the whole lot goes.
      const count = tile.houses === 5 && state.housesLeft < 4 ? 5 : 1
      player.cash += (BOARD[pos].houseCost / 2) * count
      if (tile.houses === 5) { state.hotelsLeft++; if (count === 1) state.housesLeft -= 4 } else state.housesLeft++
      tile.houses -= count
      log(state, `${player.name} sells buildings on ${BOARD[pos].name}.`, seat)
      break
    }
    case 'mortgage':
      need(myTurn || inDebt, 'Mortgage on your own turn.')
      need(canMortgage(state, seat, pos), 'You cannot mortgage that.')
      state.tiles[pos].mortgaged = true
      player.cash += mortgageValue(pos)
      log(state, `${player.name} mortgages ${BOARD[pos].name}.`, seat)
      break
    case 'unmortgage':
      need(myTurn, 'Do that on your own turn.')
      need(canUnmortgage(state, seat, pos), 'You cannot lift that mortgage.')
      state.tiles[pos].mortgaged = false
      player.cash -= unmortgageCost(pos)
      log(state, `${player.name} lifts the mortgage on ${BOARD[pos].name}.`, seat)
      break
    case 'trade': {
      need(myTurn, 'Offer trades on your own turn.')
      need(state.tradesThisTurn < 3, 'That is enough offers for one turn.')
      const t = {
        from: seat, to: data.to, give: cleanList(data.give), get: cleanList(data.get),
        giveCash: cleanCash(data.giveCash), getCash: cleanCash(data.getCash)
      }
      checkTrade(state, t)
      state.trade = t
      state.tradesThisTurn++
      log(state, `${player.name} offers ${state.players[t.to].name} a trade.`, seat)
      break
    }
    case 'accept': {
      need(mine && state.phase === 'trade', 'There is no trade to accept.')
      const t = state.trade
      checkTrade(state, t)
      const from = state.players[t.from]
      from.cash += t.getCash - t.giveCash
      player.cash += t.giveCash - t.getCash
      t.give.forEach((p) => give(state, t.to, p))
      t.get.forEach((p) => give(state, t.from, p))
      log(state, `${player.name} accepts ${from.name}'s trade.`, seat)
      state.trade = null
      break
    }
    case 'reject':
      need(mine && state.phase === 'trade', 'There is no trade to reject.')
      log(state, `${player.name} turns the trade down.`, seat)
      state.trade = null
      break
    case 'bankrupt':
      need(inDebt, 'You are not in debt.')
      bankrupt(state, seat, state.debts[0].to)
      break
    case 'end':
      need(mine && state.phase === 'manage', 'You cannot end your turn yet.')
      nextTurn(state)
      break
    default:
      throw new GameError('Unknown move.')
  }
  refresh(state)
}

module.exports = {
  createGame, apply, actor, rentFor, netWorth, ownsSet, ownedBy, groupHasHouses, raisable,
  canBuild, canSell, canMortgage, canUnmortgage, canTradeTile, mortgageValue, unmortgageCost
}
