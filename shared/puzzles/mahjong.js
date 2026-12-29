// HyperMahjong: match free pairs of tiles. Tiles sit on a half-step grid, so a
// tile covers x..x+1 and y..y+1; a free tile has nothing on top and one open side.
const { shuffle } = require('../util')

const block = (z, x0, y0, cols, rows) => {
  const out = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * 2, y: y0 + r * 2, z })
  return out
}
const LAYOUTS = {
  gate: { name: 'Gate', slots: [...block(0, 0, 0, 3, 5), ...block(0, 10, 0, 3, 5), ...block(0, 6, 2, 2, 3), ...block(1, 1, 1, 2, 4), ...block(1, 11, 1, 2, 4), ...block(1, 6, 3, 2, 2), ...block(2, 2, 3, 1, 2), ...block(2, 12, 3, 1, 2)] },
  pyramid: { name: 'Pyramid', slots: [...block(0, 0, 0, 8, 6), ...block(1, 2, 2, 6, 4), ...block(2, 4, 3, 4, 3), ...block(3, 6, 4, 2, 2)] },
  turtle: {
    name: 'Turtle',
    slots: [
      ...block(0, 2, 0, 12, 1), ...block(0, 6, 2, 8, 1), ...block(0, 4, 4, 10, 1), ...block(0, 2, 6, 12, 2),
      ...block(0, 4, 10, 10, 1), ...block(0, 6, 12, 8, 1), ...block(0, 2, 14, 12, 1),
      { x: 0, y: 7, z: 0 }, { x: 26, y: 7, z: 0 }, { x: 28, y: 7, z: 0 },
      ...block(1, 8, 2, 6, 6), ...block(2, 10, 4, 4, 4), ...block(3, 12, 6, 2, 2), { x: 13, y: 7, z: 4 }
    ]
  }
}
const FACES = 36

const overlaps = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2

function isFree(tile, tiles) {
  let left = false
  let right = false
  for (const t of tiles) {
    if (t === tile || t.gone) continue
    if (t.z > tile.z && overlaps(t, tile)) return false
    if (t.z === tile.z && Math.abs(t.y - tile.y) < 2) {
      if (t.x === tile.x - 2) left = true
      if (t.x === tile.x + 2) right = true
    }
  }
  return !(left && right)
}

/**
 * Deal by playing the board backwards: repeatedly take two free slots and give
 * them the same face. The result can always be cleared.
 */
function assign(slots, faces) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const tiles = slots.map((s) => ({ ...s, gone: false }))
    const queue = [...faces]
    let left = tiles.length
    while (left) {
      const free = shuffle(tiles.filter((t) => !t.gone && isFree(t, tiles)))
      if (free.length < 2) break
      const face = queue.pop()
      free.slice(0, 2).forEach((t) => { t.face = face })
      free.slice(0, 2).forEach((t) => { t.gone = true })
      left -= 2
    }
    if (!left) return tiles.map((t) => ({ ...t, gone: false }))
  }
  return null
}

function deal(layout) {
  const { slots } = LAYOUTS[layout]
  const faces = shuffle(Array.from({ length: slots.length / 2 }, (_, i) => i % FACES))
  return assign(slots, faces).map((t, id) => ({ ...t, id }))
}

/** Reshuffle what is left so that it can be cleared again. */
function reshuffle(tiles) {
  const rest = tiles.filter((t) => !t.gone)
  const count = {}
  rest.forEach((t) => { count[t.face] = (count[t.face] || 0) + 1 })
  const faces = shuffle(Object.entries(count).flatMap(([f, n]) => Array(n / 2).fill(Number(f))))
  const dealt = assign(rest.map(({ x, y, z }) => ({ x, y, z })), faces)
  if (!dealt) return null
  const byId = new Map(rest.map((t, i) => [t.id, dealt[i].face]))
  return tiles.map((t) => (t.gone ? t : { ...t, face: byId.get(t.id) }))
}

function findPair(tiles) {
  const seen = new Map()
  for (const t of tiles) {
    if (t.gone || !isFree(t, tiles)) continue
    if (seen.has(t.face)) return [seen.get(t.face), t]
    seen.set(t.face, t)
  }
  return null
}

module.exports = { LAYOUTS, FACES, isFree, deal, reshuffle, findPair }
