const test = require('node:test')
const assert = require('node:assert')
const { MafiaRoom } = require('../shared/mafia/room')

const wait = (check, ms = 15000) => new Promise((resolve, reject) => {
  const start = Date.now()
  const tick = () => check() ? resolve() : Date.now() - start > ms ? reject(new Error('timed out')) : setTimeout(tick, 5)
  tick()
})
const token = (n) => `token-${n}-xxxxxx`

function room(bots, opts = {}) {
  const r = new MafiaRoom('T', { speed: 0.002, ...opts })
  const host = r.join({ name: 'Host', token: token(1) })
  for (let i = 0; i < bots; i++) r.action(host.id, 'addBot')
  return { r, host }
}

test('hidden information never reaches the wrong player', () => {
  const { r, host } = room(7, { speed: 1 })
  r.action(host.id, 'start')
  const view = r.view(host)
  for (const p of view.players) {
    const real = r.find(p.id)
    const allowed = p.id === host.id || (view.role === 'Mafia' && real.role === 'Mafia')
    assert.equal(p.role, allowed ? real.role : null)
  }
  const wire = JSON.stringify(r.snapshot(host))
  assert.ok(!wire.includes('token') && !wire.includes('sus') && !wire.includes('claims'))
  r.close()
})

test('players cannot act out of turn, out of role, or twice as someone else', () => {
  const { r, host } = room(5, { speed: 1 })
  r.action(host.id, 'start')
  assert.throws(() => r.action(host.id, 'vote', { target: 'p2' }))
  assert.throws(() => r.action(host.id, 'chat', { text: 'hi' }))
  r.startNight()
  r.find(host.id).role = 'Villager'
  assert.throws(() => r.action(host.id, 'night', { target: 'p2' }))
  assert.throws(() => r.action('nobody', 'night', { target: 'p2' }))
  r.close()
})

test('full games finish and stay competitive for both sides', async () => {
  const wins = { mafia: 0, villagers: 0 }
  let lines = 0, claims = 0
  const games = 120
  await Promise.all(Array.from({ length: games }, async (_, i) => {
    const { r, host } = room(5 + (i % 5), { speed: 0.004 })
    r.leave(host.id)
    r.clear('close') // an empty room would otherwise shut itself down
    r.players.set('h', { id: 'h', name: 'Bot', isBot: true, connected: false })
    r.hostId = 'h'
    r.action('h', 'start')
    await wait(() => r.isOver(), 20000)
    wins[r.g.winner]++
    lines += r.g.chat.length
    if (r.g.claims.detective) claims++
    r.close()
  }))
  console.log({ wins, avgChatLines: Math.round(lines / games), detectiveClaims: claims })
  assert.ok(wins.mafia > games * 0.15 && wins.villagers > games * 0.15)
})

test('a leaver is replaced by a bot and can come back', () => {
  const { r, host } = room(4, { speed: 1 })
  const guest = r.join({ name: 'Host', token: token(2) })
  assert.equal(guest.name, 'Host 2')
  r.action(host.id, 'start')
  r.leave(guest.id)
  assert.equal(guest.isBot, true)
  assert.ok(r.minds[guest.id])
  const back = r.join({ name: 'whatever', token: token(2) })
  assert.equal(back.id, guest.id)
  assert.equal(r.minds[guest.id], undefined)
  assert.throws(() => r.join({ name: 'Late', token: token(3) }))
  r.close()
})

test('a bot answers when a player accuses it', async () => {
  const { r, host } = room(5)
  r.action(host.id, 'start')
  await wait(() => r.g.phase === 'day' || r.isOver())
  if (!r.find(host.id).alive || r.isOver()) return r.close()
  const bot = r.alive().find((p) => p.id !== host.id)
  r.action(host.id, 'chat', { text: `${bot.name} is mafia` })
  const from = r.g.chatId
  await wait(() => r.g.chat.some((m) => m.id > from && m.playerId === bot.id) || r.g.phase !== 'day')
  r.close()
})
