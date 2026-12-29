// HyperSort: pour colored liquid between tubes until each tube holds one color.
const { seeded } = require('../util')
const CAPACITY = 4

const colorsFor = (level) => Math.min(3 + Math.floor(level / 2), 12)
const top = (tube) => tube[tube.length - 1]
const isDone = (tube) => tube.length === CAPACITY && tube.every((c) => c === tube[0])
const isSolved = (tubes) => tubes.every((t) => !t.length || isDone(t))

function canPour(tubes, from, to) {
  if (from === to || !tubes[from].length || tubes[to].length >= CAPACITY || isDone(tubes[from])) return false
  return !tubes[to].length || top(tubes[to]) === top(tubes[from])
}

/** Pour as much of the top color as fits. Returns the new tubes and the amount. */
function pour(tubes, from, to) {
  const next = tubes.map((t) => [...t])
  const color = top(next[from])
  let amount = 0
  while (next[from].length && top(next[from]) === color && next[to].length < CAPACITY) {
    next[to].push(next[from].pop())
    amount++
  }
  return { tubes: next, amount }
}

const keyOf = (tubes) => tubes.map((t) => t.join('.')).sort().join('|')

/** Depth-first solver, best-looking pours first. Returns [from, to] moves or null. */
function solve(start, limit = 20000) {
  const seen = new Set()
  const path = []
  let budget = limit
  const search = (tubes) => {
    if (isSolved(tubes)) return true
    const key = keyOf(tubes)
    if (seen.has(key) || --budget < 0) return false
    seen.add(key)
    const moves = []
    let emptyTried = false
    for (let f = 0; f < tubes.length; f++) {
      if (!tubes[f].length || isDone(tubes[f])) continue
      const uniform = tubes[f].every((c) => c === tubes[f][0])
      emptyTried = false
      for (let t = 0; t < tubes.length; t++) {
        if (!canPour(tubes, f, t)) continue
        if (!tubes[t].length) {
          if (uniform || emptyTried) continue // pointless, or same as another empty tube
          emptyTried = true
        }
        moves.push([f, t, tubes[t].length ? tubes[t].length + 1 : 0])
      }
    }
    moves.sort((a, b) => b[2] - a[2])
    for (const [f, t] of moves) {
      path.push([f, t])
      if (search(pour(tubes, f, t).tubes)) return true
      path.pop()
    }
    return false
  }
  return search(start) ? path : null
}

/** Same level number, same puzzle. Every level is checked by the solver. */
function generate(level) {
  const colors = colorsFor(level)
  for (let salt = 0; ; salt++) {
    const random = seeded(level * 104729 + salt)
    const units = Array.from({ length: colors * CAPACITY }, (_, i) => Math.floor(i / CAPACITY))
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[units[i], units[j]] = [units[j], units[i]]
    }
    const tubes = Array.from({ length: colors }, (_, i) => units.slice(i * CAPACITY, (i + 1) * CAPACITY))
    tubes.push([], [])
    if (!tubes.some(isDone) && solve(tubes)) return tubes
  }
}

module.exports = { CAPACITY, generate, canPour, pour, isDone, isSolved, solve, top, colorsFor }
