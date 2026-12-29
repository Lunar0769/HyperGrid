const { BaseRoom } = require('../room')
const { rand } = require('../util')
const E = require('./engine')
const bot = require('./bot')

const TURN_MS = 60000

class PolyRoom extends BaseRoom {
  static game = 'poly'
  static min = 2
  static max = 4
  static defaults = { rounds: 20 }

  cleanSettings(data) {
    return { rounds: [20, 40, 0].includes(data.rounds) ? data.rounds : this.settings.rounds }
  }

  onStart() {
    const list = [...this.players.values()]
    list.forEach((p, i) => { p.index = i })
    this.seats = list
    this.state = E.createGame(list.map((p) => p.name), this.settings)
    this.drive()
  }

  isOver() { return this.state?.phase === 'over' }

  onAction(player, type, data) {
    E.apply(this.state, player.index, type, data)
    this.drive()
  }

  onSeatChange() { if (this.state && !this.isOver()) this.drive() }

  /** Schedule whoever acts next: bots think briefly, idle humans get a deadline. */
  drive() {
    this.clear('turn')
    this.deadline = null
    const seat = E.actor(this.state)
    if (seat === null) return
    const player = this.seats[seat]
    let wait
    if (player.isBot) {
      const base = { roll: 900, buy: 1100, auction: 700, trade: 1800, debt: 700, manage: 700 }[this.state.phase]
      wait = base + rand(600)
      if (this.state.phase !== 'roll' && this.state.rollId !== this.seenRoll) wait += 900 // let the dice and token land
      this.seenRoll = this.state.rollId
    } else {
      wait = player.connected ? TURN_MS : 8000
      this.deadline = Date.now() + wait * this.speed
    }
    this.after('turn', wait, () => {
      const move = bot.decide(this.state, seat)
      E.apply(this.state, seat, move.type, move.data)
      this.drive()
      this.touch()
    })
  }

  view() {
    const { chance, chest, tradeCooldown, ...state } = this.state
    return { ...state, actor: E.actor(this.state), deadline: this.deadline, seats: this.seats.map((p) => p.id) }
  }
}

module.exports = { PolyRoom }
