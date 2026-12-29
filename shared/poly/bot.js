// HyperPoly bot: values property by what it does for (and against) each player.
const { BOARD, GROUPS, groupOf } = require('./board')
const E = require('./engine')

const others = (state, seat) => state.players.filter((p) => !p.out && p.seat !== seat)

// Each seat gets a steady temperament, so bots do not all bid alike.
const nerve = (seat) => [1, 1.12, 0.92, 1.05][seat % 4]

/** What owning `pos` is worth to `seat`, in dollars. */
function worth(state, seat, pos) {
  const group = groupOf(pos)
  const def = BOARD[pos]
  const mine = group.filter((p) => p !== pos && state.tiles[p].owner === seat).length
  if (def.type === 'rail') return def.price * (1 + mine * 0.3) * nerve(seat)
  if (def.type === 'utility') return def.price * (mine ? 1.3 : 0.85) * nerve(seat)
  if (mine === group.length - 1) return def.price * 2.3 * nerve(seat)
  const rivalNeedsIt = others(state, seat).some((o) => group.every((p) => p === pos || state.tiles[p].owner === o.seat))
  return def.price * (rivalNeedsIt ? 1.6 : 1 + mine * 0.3) * nerve(seat)
}

/** Cash to keep back: roughly the worst rent within reach. */
function reserve(state, seat) {
  const me = state.players[seat]
  let worst = 0
  for (let step = 2; step <= 12; step++) {
    const pos = (me.pos + step) % 40
    const tile = state.tiles[pos]
    if (tile && tile.owner !== null && tile.owner !== seat) worst = Math.max(worst, E.rentFor(state, pos))
  }
  return Math.min(600, Math.max(60, worst * 0.8)) / nerve(seat)
}

/** Net gain for `seat` from a trade, seen from that seat's side. */
function tradeGain(state, seat, t) {
  const sender = t.from === seat
  const [gets, gives] = sender ? [t.get, t.give] : [t.give, t.get]
  const cash = sender ? t.getCash - t.giveCash : t.giveCash - t.getCash
  const rival = sender ? t.to : t.from
  const discount = (pos) => (state.tiles[pos].mortgaged ? E.mortgageValue(pos) : 0)
  let gain = cash
  gets.forEach((p) => { gain += worth(state, seat, p) - discount(p) })
  gives.forEach((p) => {
    gain -= worth(state, seat, p) - discount(p)
    const completes = groupOf(p).every((q) => state.tiles[q].owner === rival || gives.includes(q))
    if (completes && BOARD[p].type === 'street') gain -= BOARD[p].price * 1.1
  })
  return gain
}

function findTrade(state, seat) {
  const me = state.players[seat]
  if (state.tradesThisTurn > 0) return null
  for (const [key, group] of Object.entries(GROUPS)) {
    if (key === 'utility' || key === 'rail') continue
    const missing = group.filter((p) => state.tiles[p].owner !== seat)
    if (missing.length !== 1) continue
    const target = missing[0]
    const owner = state.tiles[target].owner
    if (owner === null || !E.canTradeTile(state, owner, target)) continue
    if ((state.tradeCooldown[`${seat}:${target}`] || 0) > state.round) continue

    const spare = E.ownedBy(state, seat).filter((p) => !group.includes(p) && E.canTradeTile(state, seat, p) && !E.ownsSet(state, seat, p))
    const offers = [[], ...spare.map((p) => [p])]
    let best = null
    for (const give of offers) {
      const base = { from: seat, to: owner, give, get: [target], giveCash: 0, getCash: 0 }
      const shortfall = -tradeGain(state, owner, base)
      const giveCash = Math.max(0, Math.ceil((shortfall + 20) / 10) * 10)
      if (giveCash > me.cash - reserve(state, seat) * 0.5) continue
      const trade = { ...base, giveCash }
      // Finishing a set is worth paying well over the odds.
      const gain = tradeGain(state, seat, trade) + BOARD[target].price * 1.2
      if (gain > 0 && (!best || gain > best.gain)) best = { trade, gain }
    }
    state.tradeCooldown[`${seat}:${target}`] = state.round + 4
    if (best) return best.trade
  }
  return null
}

function improve(state, seat) {
  const me = state.players[seat]
  const keep = reserve(state, seat)
  let best = null
  for (const pos of E.ownedBy(state, seat)) {
    const def = BOARD[pos]
    const tile = state.tiles[pos]
    if (E.canBuild(state, seat, pos) && me.cash - def.houseCost >= keep) {
      const gain = (def.rents[tile.houses + 1] - E.rentFor(state, pos)) / def.houseCost
      if (!best || gain > best.gain) best = { gain, move: { type: 'build', data: { pos } } }
    }
  }
  if (best) return best.move
  const lift = E.ownedBy(state, seat)
    .filter((p) => E.canUnmortgage(state, seat, p) && me.cash - E.unmortgageCost(p) >= keep + 150)
    .sort((a, b) => worth(state, seat, b) - worth(state, seat, a))[0]
  return lift === undefined ? null : { type: 'unmortgage', data: { pos: lift } }
}

function raiseCash(state, seat) {
  const mine = E.ownedBy(state, seat)
  const loose = mine
    .filter((p) => E.canMortgage(state, seat, p))
    .sort((a, b) => (E.ownsSet(state, seat, a) - E.ownsSet(state, seat, b)) || worth(state, seat, a) - worth(state, seat, b))
  if (loose.length && !E.ownsSet(state, seat, loose[0])) return { type: 'mortgage', data: { pos: loose[0] } }
  const sell = mine.filter((p) => E.canSell(state, seat, p)).sort((a, b) => BOARD[a].houseCost - BOARD[b].houseCost)[0]
  if (sell !== undefined) return { type: 'sell', data: { pos: sell } }
  if (loose.length) return { type: 'mortgage', data: { pos: loose[0] } }
  return { type: 'bankrupt' }
}

/** Next move for the acting seat: { type, data }. */
function decide(state, seat) {
  const me = state.players[seat]
  switch (state.phase) {
    case 'debt': return raiseCash(state, seat)
    case 'trade': return { type: tradeGain(state, seat, state.trade) > 0 ? 'accept' : 'reject' }
    case 'buy': {
      const price = BOARD[state.offer].price
      const value = worth(state, seat, state.offer)
      const wants = me.cash - price >= reserve(state, seat) || (value >= price * 1.5 && me.cash >= price)
      return { type: wants && me.cash >= price ? 'buy' : 'decline' }
    }
    case 'auction': {
      const a = state.auction
      const limit = Math.min(worth(state, seat, a.pos) * 0.95, me.cash - reserve(state, seat) * 0.5)
      const next = a.bid + (a.bid < BOARD[a.pos].price * 0.6 ? Math.max(10, Math.round(BOARD[a.pos].price / 80) * 10) : 10)
      return next <= limit ? { type: 'bid', data: { amount: next } } : { type: 'pass' }
    }
    case 'roll': {
      if (me.inJail) {
        // Early on, get out and buy. Later, jail is the safest place on the board.
        const open = Object.values(state.tiles).filter((t) => t.owner === null).length
        if (open > 8 && me.jailCards) return { type: 'jailCard' }
        if (open > 8 && me.cash > 250) return { type: 'payJail' }
      }
      return { type: 'roll' }
    }
    default: {
      const upgrade = improve(state, seat)
      if (upgrade) return upgrade
      const trade = findTrade(state, seat)
      return trade ? { type: 'trade', data: trade } : { type: 'end' }
    }
  }
}

module.exports = { decide, worth, tradeGain, reserve }
