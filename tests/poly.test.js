const test = require('node:test')
const assert = require('node:assert')
const E = require('../shared/poly/engine')
const bot = require('../shared/poly/bot')
const { BOARD } = require('../shared/poly/board')

const dice = (...pairs) => () => pairs.shift()
const fresh = (n = 2) => E.createGame(['A', 'B', 'C', 'D'].slice(0, n), { rounds: 0 })
const own = (s, seat, ...pos) => pos.forEach((p) => { s.tiles[p].owner = seat })

test('board has 40 spaces and 28 ownable ones', () => {
  assert.equal(BOARD.length, 40)
  assert.equal(BOARD.filter((t) => t.price).length, 28)
})

test('buying, rent and doubled rent on a full set', () => {
  const s = fresh()
  E.apply(s, 0, 'roll', {}, dice([1, 2]))
  assert.equal(s.phase, 'buy')
  E.apply(s, 0, 'buy')
  assert.equal(s.players[0].cash, 1440)
  assert.equal(E.rentFor(s, 3), 4)
  own(s, 0, 1)
  assert.equal(E.rentFor(s, 3), 8)
})

test('landing on GO pays exactly $200', () => {
  const s = fresh()
  s.players[0].pos = 37
  E.apply(s, 0, 'roll', {}, dice([1, 2]))
  assert.equal(s.players[0].cash, 1700)
})

test('doubles roll again, three doubles go to jail', () => {
  const s = fresh()
  own(s, 0, 6, 12)
  s.players[0].pos = 0
  E.apply(s, 0, 'roll', {}, dice([3, 3]))
  assert.equal(s.phase, 'roll')
  E.apply(s, 0, 'roll', {}, dice([3, 3]))
  E.apply(s, 0, 'roll', {}, dice([1, 1]))
  assert.equal(s.players[0].inJail, true)
  assert.equal(s.phase, 'manage')
})

test('everyone passing ends an auction with no sale', () => {
  const s = fresh(3)
  E.apply(s, 0, 'roll', {}, dice([1, 2]))
  E.apply(s, 0, 'decline')
  for (let i = 0; i < 3; i++) E.apply(s, E.actor(s), 'pass')
  assert.equal(s.auction, null)
  assert.equal(s.tiles[3].owner, null)
  assert.equal(s.phase, 'manage')
})

test('last bidder standing wins the auction', () => {
  const s = fresh(3)
  E.apply(s, 0, 'roll', {}, dice([1, 2]))
  E.apply(s, 0, 'decline')
  E.apply(s, 1, 'bid', { amount: 30 })
  E.apply(s, 2, 'pass')
  E.apply(s, 0, 'pass')
  assert.equal(s.tiles[3].owner, 1)
  assert.equal(s.players[1].cash, 1470)
})

test('houses must be built evenly', () => {
  const s = fresh()
  own(s, 0, 1, 3)
  E.apply(s, 0, 'build', { pos: 1 })
  assert.throws(() => E.apply(s, 0, 'build', { pos: 1 }))
  E.apply(s, 0, 'build', { pos: 3 })
  assert.equal(s.housesLeft, 30)
})

test('debt pauses the game until it is raised; hopeless debt is bankruptcy', () => {
  const s = fresh()
  own(s, 1, 37, 39)
  s.tiles[39].houses = 5
  own(s, 0, 5, 15, 25, 35)
  Object.assign(s.players[0], { pos: 36, cash: 1700 })
  E.apply(s, 0, 'roll', {}, dice([1, 2]))
  assert.equal(s.phase, 'debt')
  E.apply(s, 0, 'mortgage', { pos: 5 })
  E.apply(s, 0, 'mortgage', { pos: 15 })
  E.apply(s, 0, 'mortgage', { pos: 25 })
  assert.equal(s.phase, 'manage')
  assert.equal(s.players[0].cash, 0)

  const t = fresh()
  own(t, 1, 37, 39)
  t.tiles[39].houses = 5
  Object.assign(t.players[0], { pos: 36, cash: 100 })
  E.apply(t, 0, 'roll', {}, dice([1, 2]))
  assert.equal(t.phase, 'over')
  assert.equal(t.ranking[0].seat, 1)
})

test('illegal and malformed moves are rejected without changing the game', () => {
  const s = fresh()
  const before = JSON.stringify(s)
  for (const [seat, type, data] of [[1, 'roll'], [0, 'end'], [0, 'build', { pos: 99 }], [0, 'mortgage', {}],
    [0, 'trade', { to: 7, get: [1] }], [0, 'bid', { amount: 5 }], [0, 'nope']]) {
    assert.throws(() => E.apply(s, seat, type, data))
  }
  assert.equal(JSON.stringify(s), before)
})

test('300 bot games finish, conserve buildings and never go negative', () => {
  let trades = 0, sets = 0, knockouts = 0
  for (let g = 0; g < 300; g++) {
    const s = E.createGame(['A', 'B', 'C', 'D'].slice(0, 2 + (g % 3)), { rounds: 60 })
    let steps = 0
    while (s.phase !== 'over') {
      assert.ok(++steps < 20000, 'game stuck in ' + s.phase)
      const seat = E.actor(s)
      const move = bot.decide(s, seat)
      E.apply(s, seat, move.type, move.data)
      if (move.type === 'accept') trades++
      assert.ok(s.players.every((p) => p.cash >= 0 && Number.isInteger(p.cash)))
      const t = Object.values(s.tiles)
      assert.equal(t.reduce((n, x) => n + (x.houses < 5 ? x.houses : 0), 0) + s.housesLeft, 32)
      assert.equal(t.filter((x) => x.houses === 5).length + s.hotelsLeft, 12)
    }
    if (Object.values(s.tiles).some((x) => x.houses)) sets++
    if (s.players.some((p) => p.out)) knockouts++
  }
  console.log({ trades, gamesWithBuildings: sets, knockouts })
  assert.ok(trades > 30 && sets > 150)
})
