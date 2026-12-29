const { BaseRoom } = require('../room')
const { GameError, shuffle, rand } = require('../util')
const { POOL } = require('./words')
const ai = require('./ai')

const need = (ok, message) => { if (!ok) throw new GameError(message) }
const other = (team) => (team === 'red' ? 'blue' : 'red')

/** Empty jobs are filled by the AI, so any number of humans can play. */
class NamesRoom extends BaseRoom {
  static game = 'names'
  static min = 1
  static max = 8
  static defaults = { level: 'medium' }

  cleanSettings(data) { return { level: ai.LEVELS[data.level] ? data.level : this.settings.level } }

  addPlayer(fields) {
    const player = super.addPlayer(fields)
    // Default to the emptier team, guessing.
    const count = (team) => this.humans().filter((p) => p !== player && p.seat?.team === team).length
    player.seat = { team: count('red') <= count('blue') ? 'red' : 'blue', role: 'guesser' }
    return player
  }

  addBot() { throw new GameError('Empty seats are already played by the AI.') }

  action(playerId, type, payload) {
    if (type !== 'seat') return super.action(playerId, type, payload)
    const player = this.players.get(playerId)
    need(player, 'You are not in this room.')
    need(!this.started, 'The game is already running.')
    const { team, role } = payload || {}
    if (team === 'watch') player.seat = { team: null, role: null }
    else {
      need(['red', 'blue'].includes(team) && ['spymaster', 'guesser'].includes(role), 'Pick a seat.')
      need(role === 'guesser' || !this.crew(team, 'spymaster').some((p) => p !== player), 'That team already has a spymaster.')
      player.seat = { team, role }
    }
    this.touch()
  }

  crew(team, role) { return this.humans().filter((p) => p.seat?.team === team && p.seat.role === role) }

  onStart() {
    const roles = shuffle([...Array(9).fill('red'), ...Array(8).fill('blue'), ...Array(7).fill('neutral'), 'assassin'])
    this.g = {
      board: shuffle(POOL).slice(0, 25).map((word, i) => ({ word, role: roles[i], revealed: false, by: null })),
      turn: 'red', phase: 'clue', clue: null, made: 0, left: 0, winner: null, reason: null,
      clues: [], log: [], logId: 0
    }
    this.used = []
    this.log('Red has nine words to find and goes first.')
    this.drive()
  }

  isOver() { return this.g?.phase === 'over' }
  onSeatChange() { if (this.g && !this.isOver()) this.drive() }
  log(text, team = null) {
    this.g.log.push({ id: ++this.g.logId, text, team })
    if (this.g.log.length > 60) this.g.log.shift()
  }

  /** Let the AI act when the job at hand has no human in it. */
  drive() {
    this.clear('ai')
    const { g } = this
    if (g.phase === 'over') return
    if (g.phase === 'clue' && !this.crew(g.turn, 'spymaster').length) {
      this.after('ai', 1300 + rand(900), () => {
        const { word, number } = ai.giveClue(g.board, g.turn, this.used, this.settings.level)
        this.giveClue(word, number)
        this.drive(); this.touch()
      })
    } else if (g.phase === 'guess' && !this.crew(g.turn, 'guesser').length) {
      this.after('ai', 1700 + rand(1200), () => {
        const open = g.board.filter((c) => !c.revealed).map((c) => c.word)
        const word = ai.nextGuess(open, g.clue, g.made, this.settings.level)
        if (word) this.reveal(g.board.findIndex((c) => c.word === word))
        else { this.log(`${g.turn === 'red' ? 'Red' : 'Blue'} stops guessing.`, g.turn); this.endTurn() }
        this.drive(); this.touch()
      })
    }
  }

  onAction(player, type, data) {
    const { g } = this
    const mine = (role) => player.seat.team === g.turn && player.seat.role === role
    if (type === 'clue') {
      need(g.phase === 'clue' && mine('spymaster'), 'It is not your turn to give a clue.')
      const word = String(data.word || '').trim().toUpperCase()
      need(/^\p{L}{2,20}$/u.test(word), 'A clue is one word, letters only.')
      need(!ai.clashes(word, g.board), 'Your clue overlaps a word on the board.')
      need(!this.used.includes(word), 'That clue was already used.')
      need(Number.isInteger(data.number) && data.number >= 1 && data.number <= 9, 'Pick a number from 1 to 9.')
      this.giveClue(word, data.number)
    } else if (type === 'guess') {
      need(g.phase === 'guess' && mine('guesser'), 'It is not your turn to guess.')
      need(g.board[data.index] && !g.board[data.index].revealed, 'Pick a hidden word.')
      this.reveal(data.index)
    } else if (type === 'endTurn') {
      need(g.phase === 'guess' && mine('guesser'), 'It is not your turn.')
      need(g.made > 0, 'Make at least one guess first.')
      this.endTurn()
    } else throw new GameError('Unknown move.')
    this.drive()
  }

  giveClue(word, number) {
    const { g } = this
    this.used.push(word)
    g.clue = { word, number }
    g.clues.push({ word, number, team: g.turn })
    Object.assign(g, { phase: 'guess', made: 0, left: number + 1 })
    this.log(`${g.turn === 'red' ? 'Red' : 'Blue'} clue: ${word} ${number}`, g.turn)
  }

  reveal(index) {
    const { g } = this
    const cell = g.board[index]
    cell.revealed = true
    cell.by = g.turn
    g.made++
    g.left--
    const label = cell.role === 'neutral' ? 'a bystander' : cell.role === 'assassin' ? 'the assassin' : `a ${cell.role} word`
    this.log(`${cell.word} is ${label}.`, g.turn)
    if (cell.role === 'assassin') return this.win(other(g.turn), 'assassin')
    for (const team of ['red', 'blue']) {
      if (!g.board.some((c) => c.role === team && !c.revealed)) return this.win(team, 'found')
    }
    if (cell.role !== g.turn || g.left <= 0) this.endTurn()
  }

  endTurn() { Object.assign(this.g, { turn: other(this.g.turn), phase: 'clue', clue: null, made: 0, left: 0 }) }
  win(winner, reason) { Object.assign(this.g, { phase: 'over', winner, reason }) }

  view(player) {
    const { g } = this
    const key = g.phase === 'over' || player.seat.role === 'spymaster'
    const left = (team) => g.board.filter((c) => c.role === team && !c.revealed).length
    return {
      ...g,
      board: g.board.map((c) => ({ word: c.word, revealed: c.revealed, role: c.revealed || key ? c.role : null })),
      remaining: { red: left('red'), blue: left('blue') },
      aiTurn: !this.crew(g.turn, g.phase === 'clue' ? 'spymaster' : 'guesser').length
    }
  }
}

module.exports = { NamesRoom }
