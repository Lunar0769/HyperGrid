const { BaseRoom } = require('../room')
const { GameError, shuffle, rand } = require('../util')
const brain = require('./brain')

const need = (ok, message) => { if (!ok) throw new GameError(message) }
const POWER = { Mafia: 'kill', Doctor: 'save', Detective: 'check' }

class MafiaRoom extends BaseRoom {
  static game = 'mafia'
  static min = 4
  static max = 12
  static defaults = { nightTime: 30, dayTime: 60, voteTime: 30 }

  cleanSettings(data) {
    const range = (v, lo, hi, old) => (Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v))) : old)
    return {
      nightTime: range(data.nightTime, 15, 120, this.settings.nightTime),
      dayTime: range(data.dayTime, 30, 300, this.settings.dayTime),
      voteTime: range(data.voteTime, 15, 120, this.settings.voteTime)
    }
  }

  onStart() {
    const list = [...this.players.values()]
    const roles = [...Array(Math.max(1, Math.floor(list.length / 4))).fill('Mafia'), 'Detective', 'Doctor']
    while (roles.length < list.length) roles.push('Villager')
    const dealt = shuffle(roles)
    this.g = {
      players: list.map((p, i) => ({ id: p.id, name: p.name, role: dealt[i], alive: true })),
      phase: 'roles', round: 1, endsAt: null,
      night: { kills: {}, save: null, checks: {} },
      votes: {}, lastVotes: {}, checks: {}, claims: {},
      dawn: null, result: null, winner: null,
      chat: [], chatId: 0, log: [], logId: 0, typing: []
    }
    this.minds = {}
    this.g.players.forEach((p) => { if (this.players.get(p.id).isBot) this.minds[p.id] = brain.createMind(this.g, p) })
    this.log('Roles have been dealt.')
    this.phase('roles', 8000, () => this.startNight())
  }

  isOver() { return this.g?.phase === 'over' }
  log(text) {
    this.g.log.push({ id: ++this.g.logId, round: this.g.round, text })
    if (this.g.log.length > 80) this.g.log.shift()
  }
  alive() { return this.g.players.filter((p) => p.alive) }
  find(id) { return this.g.players.find((p) => p.id === id) }
  isBot(id) { return this.players.get(id).isBot }

  onSeatChange(player) {
    if (!this.g || this.isOver()) return
    if (player.isBot && !this.minds[player.id]) {
      this.minds[player.id] = brain.createMind(this.g, this.find(player.id))
      this.runBots()
    } else if (!player.isBot) delete this.minds[player.id]
  }

  // ── Phases ────────────────────────────────────────────────────────────────
  phase(name, ms, next) {
    this.clearPrefix('bot:')
    this.g.phase = name
    this.g.typing = []
    this.g.endsAt = ms ? Date.now() + ms * this.speed : null
    this.advance = next
    if (next) this.after('phase', ms, next)
    this.runBots()
    this.touch()
  }

  /** Move on shortly, keeping a beat so players can see what happened. */
  soon(ms = 1500) { this.after('phase', ms, this.advance) }

  startNight() {
    Object.assign(this.g, { night: { kills: {}, save: null, checks: {} }, votes: {}, dawn: null, result: null })
    this.log(`Night ${this.g.round} falls.`)
    this.phase('night', this.settings.nightTime * 1000, () => this.startDay())
  }

  startDay() {
    const { kills, save, checks } = this.g.night
    const tally = {}
    Object.values(kills).forEach((id) => { tally[id] = (tally[id] || 0) + 1 })
    const target = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0]
    for (const [detective, id] of Object.entries(checks)) {
      (this.g.checks[detective] = this.g.checks[detective] || []).push({ id, isMafia: this.find(id).role === 'Mafia' })
      if (this.minds[detective]) this.minds[detective].sus[id] = this.find(id).role === 'Mafia' ? 1 : 0
    }
    if (target && target !== save) {
      const victim = this.find(target)
      victim.alive = false
      this.g.dawn = { killed: target }
      this.log(`${victim.name} was killed. They were the ${victim.role}.`)
      brain.learnFromKill(this.g, this.minds, victim, this.g.lastVotes)
    } else if (target) {
      this.g.dawn = { saved: true }
      this.log('The Mafia attacked, but the Doctor saved their target.')
    } else {
      this.g.dawn = {}
      this.log('A quiet night. Nobody died.')
    }
    if (this.checkWin()) return
    Object.values(this.minds).forEach((m) => { m.replies = 0 })
    this.phase('day', this.settings.dayTime * 1000, () => this.startVote())
  }

  startVote() {
    this.g.votes = {}
    this.log('Voting is open.')
    this.phase('vote', this.settings.voteTime * 1000, () => this.countVotes())
  }

  countVotes() {
    const tally = {}
    Object.values(this.g.votes).forEach((id) => { tally[id] = (tally[id] || 0) + 1 })
    const order = Object.entries(tally).sort((a, b) => b[1] - a[1])
    const [top, second] = order
    const majority = top && top[0] !== 'skip' && top[1] >= Math.ceil(this.alive().length / 2) && top[1] !== second?.[1]
    let out = null
    if (majority) {
      out = this.find(top[0])
      out.alive = false
      this.log(`${out.name} was voted out. They were the ${out.role}.`)
    } else this.log('No majority. Nobody was voted out.')
    this.g.result = { out: out?.id || null, tally }
    this.g.lastVotes = this.g.votes
    brain.learnFromVote(this.g, this.minds, this.g.votes, out)
    if (this.checkWin()) return
    this.phase('result', 5000, () => { this.g.round++; this.startNight() })
  }

  checkWin() {
    const mafia = this.alive().filter((p) => p.role === 'Mafia').length
    if (mafia && mafia < this.alive().length - mafia) return false
    this.g.winner = mafia ? 'mafia' : 'villagers'
    this.log(mafia ? 'The Mafia controls the village.' : 'The village is safe. All Mafia are gone.')
    this.clear('phase')
    this.phase('over')
    return true
  }

  // ── Player actions ────────────────────────────────────────────────────────
  onAction(player, type, data) {
    const me = this.find(player.id)
    switch (type) {
      case 'night': return this.nightAction(me, data.target)
      case 'vote': return this.vote(me, data.target)
      case 'chat': return this.chat(me, data.text)
      case 'skipPhase':
        need(this.hostId === player.id, 'Only the host can do that.')
        need(this.advance && !this.isOver(), 'Nothing to skip.')
        this.clear('phase')
        return this.advance()
      default: throw new GameError('Unknown move.')
    }
  }

  nightAction(me, targetId) {
    const target = this.find(targetId)
    need(this.g.phase === 'night' && me.alive && POWER[me.role], 'You cannot act right now.')
    need(target?.alive, 'Pick a living player.')
    need(me.role !== 'Mafia' || target.role !== 'Mafia', 'You cannot target your own side.')
    need(me.role !== 'Detective' || target.id !== me.id, 'You cannot investigate yourself.')
    const { night } = this.g
    if (me.role === 'Mafia') night.kills[me.id] = target.id
    if (me.role === 'Doctor') night.save = target.id
    if (me.role === 'Detective') night.checks[me.id] = target.id
    const done = this.alive().every((p) =>
      p.role === 'Villager' || (p.role === 'Mafia' ? night.kills[p.id] : p.role === 'Doctor' ? night.save : night.checks[p.id]))
    if (done) this.soon()
  }

  vote(me, targetId) {
    need(this.g.phase === 'vote' && me.alive, 'You cannot vote right now.')
    need(targetId === 'skip' || (this.find(targetId)?.alive && targetId !== me.id), 'Pick a living player.')
    this.g.votes[me.id] = targetId
    if (this.alive().every((p) => this.g.votes[p.id])) this.soon()
  }

  chat(me, raw) {
    const text = String(raw || '').trim().slice(0, 200)
    need(text, 'Say something first.')
    need(me.alive && this.g.phase === 'day', 'You can only talk during the day.')
    const read = brain.readMessage(this.g, me.id, text)
    if (read.claim) {
      const list = (this.g.claims[read.claim] = this.g.claims[read.claim] || [])
      if (!list.includes(me.id)) list.push(me.id)
    }
    const message = { id: ++this.g.chatId, playerId: me.id, name: me.name, text, target: read.target, tone: read.tone }
    this.g.chat.push(message)
    if (this.g.chat.length > 100) this.g.chat.shift()
    brain.hear(this.g, this.minds, me.id, read)

    // Bots answer people who talk to them.
    const mind = this.minds[read.target]
    if (!this.isBot(me.id) && mind && this.find(read.target).alive && mind.replies < 3) {
      mind.replies++
      const bot = this.find(read.target)
      this.type(bot, `reply${message.id}`, 700 + rand(900), () => brain.reply(this.g, bot, mind, message))
    }
  }

  // ── Bots ──────────────────────────────────────────────────────────────────
  /** Think, show "typing", then send. Longer messages take longer to type. */
  type(bot, key, delay, compose) {
    this.after(`bot:${bot.id}:${key}`, delay, () => {
      const text = compose()
      if (!text) return
      this.g.typing.push(bot.id)
      this.touch()
      this.after(`bot:${bot.id}:${key}:send`, 600 + text.length * 35, () => {
        this.g.typing.splice(this.g.typing.indexOf(bot.id), 1)
        if (bot.alive) this.chat(bot, text)
        this.touch()
      })
    })
  }

  runBots() {
    const { phase } = this.g
    const bots = this.alive().filter((p) => this.minds[p.id])
    for (const bot of bots) {
      const mind = this.minds[bot.id]
      if (phase === 'night' && POWER[bot.role]) {
        this.after(`bot:${bot.id}:night`, 1500 + rand(5000), () => {
          this.nightAction(bot, brain.nightTarget(this.g, bot, mind))
          this.touch()
        })
      } else if (phase === 'day') {
        const talk = brain.TEMPERS[mind.temper].talk
        const span = this.settings.dayTime * 1000 * 0.75
        for (let i = 0; i < talk; i++) {
          this.type(bot, `talk${i}`, 1500 + (span * (i + Math.random())) / talk, () => brain.speak(this.g, bot, mind))
        }
      } else if (phase === 'vote') {
        this.after(`bot:${bot.id}:vote`, 1500 + rand(Math.min(9000, this.settings.voteTime * 500)), () => {
          this.vote(bot, brain.voteTarget(this.g, bot, mind))
          this.touch()
        })
      }
    }
  }

  /** Only what this player is allowed to know. */
  view(player) {
    const { g } = this
    const me = this.find(player.id)
    const over = g.phase === 'over'
    const canSee = (p) => over || !p.alive || p.id === me.id || (me.role === 'Mafia' && p.role === 'Mafia')
    const { kills, save, checks } = g.night
    return {
      phase: g.phase, round: g.round, endsAt: g.endsAt, winner: g.winner,
      players: g.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, isBot: this.isBot(p.id), role: canSee(p) ? p.role : null })),
      role: me.role,
      myTarget: me.role === 'Mafia' ? kills[me.id] : me.role === 'Doctor' ? save : me.role === 'Detective' ? checks[me.id] : null,
      partnerTargets: me.role === 'Mafia' ? Object.entries(kills).filter(([id]) => id !== me.id).map(([, t]) => t) : [],
      findings: g.checks[me.id] || [],
      votes: g.votes, dawn: g.dawn, result: g.result, typing: g.typing,
      chat: g.chat.slice(-60).map(({ id, playerId, name, text }) => ({ id, playerId, name, text })),
      log: g.log.slice(-40)
    }
  }
}

module.exports = { MafiaRoom }
