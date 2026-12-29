// HyperArrows: snaking arrows fill the board. Tap one and it slides out head
// first - if nothing blocks the way. Levels are built in reverse: each new arrow
// must have a clear exit through everything placed before it... so removing them
// newest-first always works, and every level is solvable.
const { seeded } = require('../util')
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]

const levelSize = (level) => Math.min(6 + Math.floor((level - 1) / 2), 14)

function exitPath(size, [x, y], dir) {
  const path = []
  const [dx, dy] = DIRS[dir]
  for (let cx = x + dx, cy = y + dy; cx >= 0 && cy >= 0 && cx < size && cy < size; cx += dx, cy += dy) path.push([cx, cy])
  return path
}

function generate(level) {
  const random = seeded(level * 7919 + 17)
  const rand = (n) => Math.floor(random() * n)
  const size = levelSize(level)
  const grid = Array.from({ length: size }, () => Array(size).fill(-1))
  const arrows = []
  const maxLength = Math.min(3 + Math.ceil(level / 3), 9)
  const target = size * size * Math.min(0.62 + level * 0.012, 0.86)
  let filled = 0

  for (let attempt = 0; attempt < size * size * 60 && filled < target; attempt++) {
    const head = [rand(size), rand(size)]
    if (grid[head[1]][head[0]] !== -1) continue
    const dir = rand(4)
    const exit = exitPath(size, head, dir)
    if (exit.some(([x, y]) => grid[y][x] !== -1)) continue // must leave past everything already here
    const lane = new Set(exit.map(([x, y]) => `${x},${y}`))
    // Grow the tail backwards from the head; it may not sit in its own exit lane.
    const cells = [head]
    const taken = new Set([`${head[0]},${head[1]}`])
    const want = 2 + rand(maxLength - 1)
    let step = (dir + 2) % 4
    while (cells.length < want) {
      const [x, y] = cells[cells.length - 1]
      const options = (cells.length === 1 ? [step] : [step, step, (step + 1) % 4, (step + 3) % 4]).filter((d) => {
        const nx = x + DIRS[d][0]
        const ny = y + DIRS[d][1]
        return grid[ny]?.[nx] === -1 && !taken.has(`${nx},${ny}`) && !lane.has(`${nx},${ny}`)
      })
      if (!options.length) break
      step = options[rand(options.length)]
      const cell = [x + DIRS[step][0], y + DIRS[step][1]]
      cells.push(cell)
      taken.add(`${cell[0]},${cell[1]}`)
    }
    if (cells.length < 2) continue
    const id = arrows.length
    cells.forEach(([x, y]) => { grid[y][x] = id })
    arrows.push({ id, cells, dir, color: rand(6) })
    filled += cells.length
  }
  return { level, size, arrows }
}

/** The first arrow in the way, or null when the exit is clear. */
function blocker(size, arrows, arrow) {
  for (const [x, y] of exitPath(size, arrow.cells[0], arrow.dir)) {
    const hit = arrows.find((a) => a.id !== arrow.id && a.cells.some(([cx, cy]) => cx === x && cy === y))
    if (hit) return hit
  }
  return null
}

module.exports = { DIRS, generate, exitPath, blocker, levelSize }
