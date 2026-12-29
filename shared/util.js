const rand = (n) => Math.floor(Math.random() * n)
const pick = (list) => list[rand(list.length)]

// Fisher-Yates. `sort(() => Math.random() - 0.5)` is measurably biased.
function shuffle(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Small seedable generator, used by the daily puzzles so everyone gets the same one.
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Thrown for any illegal move. The message is safe to show to the player. */
class GameError extends Error {}

module.exports = { rand, pick, shuffle, seeded, GameError }
