// HyperBlocks: drop three pieces at a time on an 8x8 board and clear full lines.
const SIZE = 8
const base = [
  ['X'], ['XX'], ['XXX'], ['XXXX'], ['XXXXX'], ['XX', 'XX'], ['XXX', 'XXX'], ['XXX', 'XXX', 'XXX'],
  ['X.', 'XX'], ['X..', 'X..', 'XXX'], ['XXX', '.X.'], ['XX.', '.XX'], ['X.', 'X.', 'XX'], ['.X', '.X', 'XX'], ['.XX', 'XX.']
]
const rotate = (rows) => [...rows[0]].map((_, x) => rows.map((r) => r[x]).reverse().join(''))
const SHAPES = []
base.forEach((rows) => {
  const seen = new Set()
  for (let i = 0, r = rows; i < 4; i++, r = rotate(r)) {
    const key = r.join('/')
    if (seen.has(key)) continue
    seen.add(key)
    const cells = []
    r.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') cells.push([x, y]) }))
    SHAPES.push({ cells, w: r[0].length, h: r.length })
  }
})
const COLOR_COUNT = 6

const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0))

function fits(board, piece, x, y) {
  return piece.cells.every(([dx, dy]) => board[y + dy]?.[x + dx] === 0)
}
function anywhere(board, piece) {
  for (let y = 0; y <= SIZE - piece.h; y++) for (let x = 0; x <= SIZE - piece.w; x++) if (fits(board, piece, x, y)) return true
  return false
}

/** Returns { board, lines, cleared: [[x, y]...] } without touching the input. */
function place(board, piece, x, y) {
  const next = board.map((r) => [...r])
  piece.cells.forEach(([dx, dy]) => { next[y + dy][x + dx] = piece.color })
  const rows = next.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0)
  const cols = next[0].map((_, i) => (next.every((r) => r[i]) ? i : -1)).filter((i) => i >= 0)
  const cleared = []
  for (let cy = 0; cy < SIZE; cy++) for (let cx = 0; cx < SIZE; cx++) if (rows.includes(cy) || cols.includes(cx)) cleared.push([cx, cy])
  cleared.forEach(([cx, cy]) => { next[cy][cx] = 0 })
  return { board: next, lines: rows.length + cols.length, cleared }
}

const points = (cells, lines, combo) => cells + (lines ? lines * (lines + 1) * 5 * Math.max(1, combo) : 0)

/** Deal three pieces; the first is always playable, so a deal never ends the game by itself. */
function deal(board, random = Math.random) {
  const make = () => ({ ...SHAPES[Math.floor(random() * SHAPES.length)], color: 1 + Math.floor(random() * COLOR_COUNT) })
  const hand = [make(), make(), make()]
  const playable = SHAPES.filter((s) => anywhere(board, s))
  if (!hand.some((p) => anywhere(board, p)) && playable.length) {
    hand[0] = { ...playable[Math.floor(random() * playable.length)], color: hand[0].color }
  }
  return hand
}

const isStuck = (board, hand) => hand.some(Boolean) && !hand.some((p) => p && anywhere(board, p))

module.exports = { SIZE, SHAPES, emptyBoard, fits, anywhere, place, points, deal, isStuck }
