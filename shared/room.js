const { GameError, pick } = require('./util')

const BOT_NAMES = [
  'Raven', 'Kira', 'Blaze', 'Nix', 'Viper', 'Storm', 'Echo', 'Juno', 'Zed', 'Nova', 'Flux', 'Orion',
  'Maya', 'Dex', 'Rook', 'Lyra', 'Ash', 'Milo', 'Vega', 'Koda', 'Iris', 'Jett', 'Sable', 'Quinn'
]

/**
 * Transport-agnostic game room. The Socket.IO server runs it for multiplayer;
 * the browser runs the very same class for solo games against bots.
 *
 * Subclasses set the static fields and implement:
 *   onStart(), onAction(player, type, payload), view(player), and optionally
 *   onSeatChange(player) - called when a bot takes over a seat or its human returns.
 */
class BaseRoom {
  static game = 'base'
  static min = 2
  static max = 4
  static defaults = {}

  constructor(id, { onState = () => {}, onClose = () => {}, onKick = () => {}, speed = 1 } = {}) {
    this.id = id
    this.onState = onState
    this.onClose = onClose
    this.onKick = onKick
    this.speed = speed // multiplies every delay; tests use a tiny value
    this.players = new Map()
    this.hostId = null
    this.started = false
    this.settings = { ...this.constructor.defaults }
    this.timers = new Map()
    this.nextId = 1
    this.closed = false
  }

  // ── Timers ────────────────────────────────────────────────────────────────
  after(key, ms, fn) {
    this.clear(key)
    this.timers.set(key, setTimeout(() => {
      this.timers.delete(key)
      try { fn() } catch (err) { console.error(`[${this.constructor.game}:${this.id}] ${key}`, err) }
    }, ms * this.speed))
  }

  clear(key) {
    clearTimeout(this.timers.get(key))
    this.timers.delete(key)
  }

  clearPrefix(prefix) {
    for (const key of [...this.timers.keys()]) if (key.startsWith(prefix)) this.clear(key)
  }

  // ── Broadcasting: many changes in one tick become one message ─────────────
  touch() {
    if (this.dirty || this.closed) return
    this.dirty = true
    setTimeout(() => {
      this.dirty = false
      if (this.closed) return
      for (const p of this.players.values()) if (p.connected) this.onState(p.id, this.snapshot(p))
    }, 0)
  }

  snapshot(player) {
    const { game, min, max } = this.constructor
    return {
      you: player.id,
      now: Date.now(),
      room: {
        id: this.id, game, min, max,
        started: this.started,
        hostId: this.hostId,
        settings: this.settings,
        players: [...this.players.values()].map((p) => ({
          id: p.id, name: p.name, isBot: p.isBot, connected: p.connected, ...(p.seat ? { seat: p.seat } : {})
        }))
      },
      game: this.started ? this.view(player) : null
    }
  }

  // ── Membership ────────────────────────────────────────────────────────────
  humans() { return [...this.players.values()].filter((p) => !p.isBot) }

  uniqueName(raw) {
    const base = String(raw || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16) || 'Player'
    const used = new Set([...this.players.values()].map((p) => p.name.toLowerCase()))
    let name = base
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} ${n}`
    return name
  }

  join({ name, token }) {
    if (typeof token !== 'string' || token.length < 8 || token.length > 64) throw new GameError('Invalid session.')
    let player = [...this.players.values()].find((p) => p.token === token)
    if (player) {
      const returning = player.isBot
      player.connected = true
      player.isBot = false
      this.clear(`gone:${player.id}`)
      if (returning && this.started) this.onSeatChange(player)
    } else {
      if (this.started) throw new GameError('That game has already started.')
      if (this.players.size >= this.constructor.max) throw new GameError('That room is full.')
      player = this.addPlayer({ name: this.uniqueName(name), token, isBot: false, connected: true })
    }
    this.clear('close')
    this.fixHost()
    this.touch()
    return player
  }

  addPlayer(fields) {
    const player = { id: `p${this.nextId++}`, ...fields }
    this.players.set(player.id, player)
    return player
  }

  addBot() {
    if (this.players.size >= this.constructor.max) throw new GameError('That room is full.')
    const used = new Set([...this.players.values()].map((p) => p.name))
    const free = BOT_NAMES.filter((n) => !used.has(n))
    return this.addPlayer({ name: this.uniqueName(pick(free)), token: null, isBot: true, connected: false })
  }

  disconnect(id) {
    const player = this.players.get(id)
    if (!player || player.isBot) return
    player.connected = false
    // A page refresh reconnects within seconds, so keep the seat for a while.
    this.after(`gone:${id}`, this.started ? 45000 : 15000, () => this.leave(id))
    this.fixHost()
    this.checkEmpty()
    if (this.started) this.onSeatChange(player)
    this.touch()
  }

  leave(id) {
    const player = this.players.get(id)
    if (!player) return
    this.clear(`gone:${id}`)
    player.connected = false
    if (this.started) {
      player.isBot = true // a bot finishes the game; the token lets its owner come back
      this.onSeatChange(player)
    } else {
      this.players.delete(id)
    }
    this.fixHost()
    this.checkEmpty()
    this.touch()
  }

  fixHost() {
    const host = this.players.get(this.hostId)
    if (host && !host.isBot && host.connected) return
    const next = this.humans().find((p) => p.connected)
    if (next) this.hostId = next.id
  }

  checkEmpty() {
    if ([...this.players.values()].some((p) => p.connected)) return
    this.after('close', 60000, () => this.close())
  }

  close() {
    if (this.closed) return
    this.closed = true
    for (const key of [...this.timers.keys()]) this.clear(key)
    this.onClose(this)
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  action(playerId, type, payload) {
    const player = this.players.get(playerId)
    if (!player) throw new GameError('You are not in this room.')
    const data = payload && typeof payload === 'object' ? payload : {}
    const needHost = () => { if (this.hostId !== playerId) throw new GameError('Only the host can do that.') }
    const needLobby = () => { if (this.started) throw new GameError('The game is already running.') }

    switch (type) {
      case 'addBot': needHost(); needLobby(); this.addBot(); break
      case 'removeBot': {
        needHost(); needLobby()
        const bots = [...this.players.values()].filter((p) => p.isBot)
        const bot = bots.find((p) => p.id === data.id) || bots[bots.length - 1]
        if (bot) this.players.delete(bot.id)
        break
      }
      case 'kick': {
        needHost(); needLobby()
        if (data.id === playerId || !this.players.has(data.id)) throw new GameError('Cannot remove that player.')
        this.clear(`gone:${data.id}`)
        this.players.delete(data.id)
        this.onKick(data.id)
        break
      }
      case 'settings': needHost(); needLobby(); this.settings = this.cleanSettings(data); break
      case 'start': {
        needHost(); needLobby()
        if (this.players.size < this.constructor.min) throw new GameError(`At least ${this.constructor.min} players are needed.`)
        this.started = true
        this.onStart()
        break
      }
      case 'lobby': { // back to the lobby for a rematch
        needHost()
        if (this.started && !this.isOver()) throw new GameError('Finish this game first.')
        this.started = false
        for (const key of [...this.timers.keys()]) if (!key.startsWith('gone:') && key !== 'close') this.clear(key)
        for (const p of [...this.players.values()]) if (p.isBot && p.token) this.players.delete(p.id)
        break
      }
      default:
        if (!this.started) throw new GameError('The game has not started.')
        this.onAction(player, type, data)
    }
    this.touch()
  }

  cleanSettings() { return this.settings }
  onSeatChange() {}
  isOver() { return false }
}

module.exports = { BaseRoom }
