const { THEMES, POOL } = require('./words')
const { shuffle } = require('../util')

// link: weakest association the AI will bet on. margin: safety distance to wrong words.
// noise and forget: how fuzzy a guesser's memory is.
const LEVELS = {
  easy: { max: 2, link: 0.42, margin: -0.08, noise: 0.5, forget: 0.3, floor: 0.42 },
  medium: { max: 3, link: 0.36, margin: 0, noise: 0.3, forget: 0.14, floor: 0.36 },
  hard: { max: 4, link: 0.32, margin: 0.03, noise: 0.1, forget: 0.02, floor: 0.28 }
}

// word -> [[theme, strength]], so shared ideas are found without scanning every theme
const INDEX = {}
for (const [clue, theme] of Object.entries(THEMES)) {
  for (const [word, strength] of Object.entries(theme)) (INDEX[word] = INDEX[word] || []).push([clue, strength])
}

/** 0..1: how strongly `clue` suggests `word`. */
function similarity(clue, word) {
  const direct = THEMES[clue]?.[word] || THEMES[word]?.[clue]
  if (direct) return direct
  let shared = 0
  for (const [theme, strength] of INDEX[word] || []) shared += strength * (THEMES[theme][clue] || 0)
  const stem = clue.length > 3 && word.length > 3 && (clue.startsWith(word.slice(0, 4)) || word.startsWith(clue.slice(0, 4)))
  return Math.min(0.85, (shared ? 0.28 + shared * 0.17 : 0) + (stem ? 0.35 : 0))
}

/** A clue may not be, contain, or sit inside a word still on the board. */
const clashes = (clue, board) => board.some((c) => !c.revealed && (c.word.includes(clue) || clue.includes(c.word)))

function giveClue(board, team, used, level = 'medium') {
  const { max, link: weakest, margin } = LEVELS[level]
  const open = board.filter((c) => !c.revealed)
  let best = null
  for (const clue of shuffle([...new Set([...Object.keys(THEMES), ...POOL])])) {
    if (used.includes(clue) || clashes(clue, board)) continue
    const mine = []
    let danger = 0
    for (const cell of open) {
      const s = similarity(clue, cell.word)
      if (cell.role === team) mine.push({ word: cell.word, s })
      else danger = Math.max(danger, s * (cell.role === 'assassin' ? 1.35 : cell.role === 'neutral' ? 0.85 : 1))
    }
    mine.sort((a, b) => b.s - a.s)
    let score = 0
    for (let n = 1; n <= Math.min(max, mine.length); n++) {
      const link = mine[n - 1].s
      if (link < weakest || link <= danger + margin) break
      score += link
      const total = score + n * 1.1 - danger * 0.5
      if (!best || total > best.total) best = { total, word: clue, number: n, targets: mine.slice(0, n).map((m) => m.word) }
    }
  }
  if (best) return { word: best.word, number: best.number, targets: best.targets }
  // Nothing safe links up: point at the single best word we can.
  let fallback = null
  for (const cell of open.filter((c) => c.role === team)) {
    for (const clue of Object.keys(THEMES)) {
      if (used.includes(clue) || clashes(clue, board)) continue
      const s = similarity(clue, cell.word) - Math.max(...open.filter((c) => c.role === 'assassin').map((c) => similarity(clue, c.word)), 0)
      if (!fallback || s > fallback.s) fallback = { s, word: clue, number: 1, targets: [cell.word] }
    }
  }
  return { word: fallback.word, number: 1, targets: fallback.targets }
}

/**
 * Next guess, or null to stop. `words` holds only the unrevealed words: the
 * guesser is never given the key, so it plays by the same rules as a person.
 */
function nextGuess(words, clue, made, level = 'medium') {
  const { noise, forget, floor } = LEVELS[level]
  if (made >= clue.number) return null
  const ranked = words
    .map((word) => ({ word, s: similarity(clue.word, word) * (Math.random() < forget ? 0.3 : 1) + (Math.random() - 0.5) * noise }))
    .sort((a, b) => b.s - a.s)
  const top = ranked[0]
  if (!top) return null
  if (made === 0) return top.word // the rules require at least one guess
  return top.s >= floor ? top.word : null
}

module.exports = { LEVELS, similarity, clashes, giveClue, nextGuess }
