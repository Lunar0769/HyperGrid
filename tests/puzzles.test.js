const test = require('node:test')
const assert = require('node:assert')
const blocks = require('../shared/puzzles/blocks')
const arrows = require('../shared/puzzles/arrows')
const sort = require('../shared/puzzles/sort')
const mahjong = require('../shared/puzzles/mahjong')

test('blocks: rows and columns clear together', () => {
  const b = blocks.emptyBoard()
  for (let i = 1; i < 8; i++) { b[0][i] = 1; b[i][0] = 1 }
  const r = blocks.place(b, { cells: [[0, 0]], w: 1, h: 1, color: 2 }, 0, 0)
  assert.equal(r.lines, 2)
  assert.equal(r.cleared.length, 15)
  assert.ok(r.board.flat().every((c) => c === 0))
  assert.equal(b[0][0], 0)
})
test('blocks: a new hand is always playable while anything fits', () => {
  const b = blocks.emptyBoard().map((r) => r.map(() => 1))
  b[3][3] = 0
  for (let i = 0; i < 200; i++) assert.equal(blocks.isStuck(b, blocks.deal(b)), false)
})
test('arrows: levels 1-60 are solvable and well filled', () => {
  let worst = 1
  for (let l = 1; l <= 60; l++) {
    const { size, arrows: list } = arrows.generate(l)
    let left = [...list]
    worst = Math.min(worst, list.reduce((n, a) => n + a.cells.length, 0) / size ** 2)
    while (left.length) {
      const free = left.find((a) => !arrows.blocker(size, left, a))
      assert.ok(free, `level ${l} is stuck`)
      left = left.filter((a) => a !== free)
    }
  }
  console.log('arrows lowest fill', worst.toFixed(2))
  assert.ok(worst > 0.45)
})
test('sort: levels 1-40 generate quickly and solve', () => {
  let slowest = 0
  for (let l = 1; l <= 40; l++) {
    const t0 = performance.now()
    let tubes = sort.generate(l)
    slowest = Math.max(slowest, performance.now() - t0)
    for (const [f, t] of sort.solve(tubes)) { assert.ok(sort.canPour(tubes, f, t)); tubes = sort.pour(tubes, f, t).tubes }
    assert.ok(sort.isSolved(tubes))
  }
  console.log('sort slowest generation ms', Math.round(slowest))
  assert.ok(slowest < 1500)
})
test('mahjong: deals use every slot in pairs and start with a move', () => {
  for (const key of Object.keys(mahjong.LAYOUTS)) {
    const { slots } = mahjong.LAYOUTS[key]
    assert.equal(slots.length % 2, 0)
    for (const a of slots) for (const b of slots) if (a !== b && a.z === b.z) assert.ok(Math.abs(a.x - b.x) >= 2 || Math.abs(a.y - b.y) >= 2, `${key} overlap`)
    let slow = 0
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now()
      let tiles = mahjong.deal(key)
      slow = Math.max(slow, performance.now() - t0)
      const count = {}
      tiles.forEach((t) => { count[t.face] = (count[t.face] || 0) + 1 })
      assert.ok(Object.values(count).every((n) => n % 2 === 0))
      for (let n = 0; n < 10; n++) {
        const pair = mahjong.findPair(tiles)
        if (!pair) break
        tiles = tiles.map((t) => (pair.some((p) => p.id === t.id) ? { ...t, gone: true } : t))
      }
      const again = mahjong.reshuffle(tiles)
      if (again) assert.ok(mahjong.findPair(again))
    }
    console.log(key, slots.length, 'tiles, slowest deal ms', Math.round(slow))
  }
})
