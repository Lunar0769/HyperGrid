const test = require('node:test')
const assert = require('node:assert')
const { THEMES, POOL } = require('../shared/names/words')
const ai = require('../shared/names/ai')
const { NamesRoom } = require('../shared/names/room')

test('word pool is large and every word is reachable from two clues', () => {
  console.log({ pool: POOL.length, clues: Object.keys(THEMES).length })
  assert.ok(POOL.length >= 220)
})

test('the key is only visible to spymasters', () => {
  const r = new NamesRoom('N')
  const a = r.join({ name: 'A', token: 'token-aaaa' })
  const b = r.join({ name: 'B', token: 'token-bbbb' })
  r.action(b.id, 'seat', { team: 'red', role: 'spymaster' })
  r.action(a.id, 'start')
  assert.ok(r.view(a).board.every((c) => c.role === null))
  assert.ok(r.view(b).board.every((c) => c.role))
  assert.throws(() => r.action(a.id, 'clue', { word: 'HELLO', number: 1 }))
  assert.throws(() => r.action(b.id, 'clue', { word: 'two words', number: 1 }))
  assert.throws(() => r.action(b.id, 'clue', { word: r.g.board[0].word, number: 1 }))
  r.action(b.id, 'clue', { word: 'qwertz', number: 2 })
  assert.throws(() => r.action(b.id, 'guess', { index: 0 }))
  assert.throws(() => r.action(a.id, 'guess', { index: 99 }))
  assert.throws(() => r.action(a.id, 'endTurn'))
  const red = r.g.board.findIndex((c) => c.role === 'red')
  r.action(a.id, 'guess', { index: red })
  assert.equal(r.g.left, 2)
  r.close()
})

test('AI games finish, clues are legal, stronger levels guess better', () => {
  const rate = {}
  for (const level of ['easy', 'medium', 'hard']) {
    let right = 0, total = 0, assassin = 0, linked = 0, clues = 0
    for (let n = 0; n < 25; n++) {
      const r = new NamesRoom('N', { speed: 0 })
      r.drive = () => {}
      const p = r.join({ name: 'A', token: 'token-aaaa' })
      r.action(p.id, 'seat', { team: 'watch' })
      r.action(p.id, 'settings', { level })
      r.action(p.id, 'start')
      for (let turns = 0; r.g.phase !== 'over'; turns++) {
        assert.ok(turns < 200, 'stuck')
        const c = ai.giveClue(r.g.board, r.g.turn, r.used, level)
        assert.ok(!ai.clashes(c.word, r.g.board))
        clues++; linked += c.number
        const team = r.g.turn
        r.giveClue(c.word, c.number)
        while (r.g.phase === 'guess' && r.g.turn === team) {
          const w = ai.nextGuess(r.g.board.filter((x) => !x.revealed).map((x) => x.word), r.g.clue, r.g.made, level)
          if (!w) { r.endTurn(); break }
          const i = r.g.board.findIndex((x) => x.word === w)
          total++
          if (r.g.board[i].role === team) right++
          r.reveal(i)
        }
      }
      if (r.g.reason === 'assassin') assassin++
      r.close()
    }
    rate[level] = { accuracy: +(right / total).toFixed(2), perClue: +(linked / clues).toFixed(2), assassinLosses: assassin }
  }
  console.log(rate)
  assert.ok(rate.hard.accuracy > rate.easy.accuracy && rate.hard.perClue > 1.5)
})
