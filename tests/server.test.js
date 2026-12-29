// End-to-end over real sockets.
const test = require('node:test')
const assert = require('node:assert')
const { spawn } = require('node:child_process')
const { io } = require('socket.io-client')

const PORT = 3977
const url = `http://localhost:${PORT}`
let server
const sockets = []
const connect = () => { const s = io(url, { transports: ['websocket'], forceNew: true }); sockets.push(s); s.on('room:state', (x) => { s.state = x }); return s }
const ask = (s, event, data) => new Promise((r) => s.emit(event, data, r))
const until = async (check, ms = 8000) => { const t = Date.now(); while (!check()) { if (Date.now() - t > ms) throw new Error('timed out'); await new Promise((r) => setTimeout(r, 15)) } }

test.before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] })
  await new Promise((r) => server.stdout.once('data', r))
})
test.after(() => { sockets.forEach((s) => s.close()); server.kill() })

const join = (s, game, roomId, name, create) => ask(s, 'room:join', { game, roomId, name, create, token: `tok-${name}-12345` })

test('create, join, start and play HyperPoly; server owns the state', async () => {
  const [a, b] = [connect(), connect()]
  assert.equal((await join(b, 'poly', 'POLY1', 'Bea')).ok, false) // not created yet
  assert.equal((await join(a, 'poly', 'POLY1', 'Al', true)).ok, true)
  assert.equal((await join(b, 'poly', 'poly1', 'Bea')).ok, true)
  assert.equal((await ask(b, 'room:action', { type: 'start' })).ok, false)
  assert.equal((await ask(a, 'room:action', { type: 'start' })).ok, true)
  await until(() => b.state?.game)
  assert.equal((await ask(b, 'room:action', { type: 'roll' })).ok, false)
  assert.equal((await ask(a, 'room:action', { type: 'roll' })).ok, true)
  await until(() => b.state.game.rollId === 1)
  assert.equal(b.state.game.chance, undefined)
})

test('reconnecting keeps the seat', async () => {
  const a = connect()
  await join(a, 'poly', 'BACK1', 'Al', true)
  await ask(a, 'room:action', { type: 'addBot' })
  await ask(a, 'room:action', { type: 'start' })
  await until(() => a.state?.game)
  const { you } = a.state
  a.close()
  const again = connect()
  assert.equal((await join(again, 'poly', 'BACK1', 'Al')).ok, true)
  await until(() => again.state)
  assert.equal(again.state.you, you)
})

test('a kicked player is told and removed', async () => {
  const [a, b] = [connect(), connect()]
  await join(a, 'mafia', 'KICK1', 'Al', true)
  await join(b, 'mafia', 'KICK1', 'Bea')
  let message
  b.on('room:closed', (m) => { message = m.message })
  await until(() => a.state?.room.players.length === 2)
  await ask(a, 'room:action', { type: 'kick', payload: { id: a.state.room.players[1].id } })
  await until(() => message)
  assert.equal((await ask(b, 'room:action', { type: 'chat' })).ok, false)
})

test('HyperGrid still works exactly as before', async () => {
  const [x, o] = [connect(), connect()]
  let room, game
  x.on('roomUpdate', (r) => { room = r }); x.on('gameUpdate', (g) => { game = g })
  x.emit('joinRoom', { roomId: 'GRID01', username: 'Xena', isHost: true })
  await until(() => room)
  o.emit('joinRoom', { roomId: 'GRID01', username: 'Otto' })
  await until(() => room.players.length === 2)
  x.emit('assignPlayer', { roomId: 'GRID01', userId: x.id, symbol: 'X' })
  x.emit('assignPlayer', { roomId: 'GRID01', userId: o.id, symbol: 'O' })
  x.emit('startGame', { roomId: 'GRID01' })
  await until(() => game.gameStatus === 'playing')
  x.emit('selectBoard', { roomId: 'GRID01', boardIndex: 4 })
  x.emit('makeMove', { roomId: 'GRID01', boardIndex: 4, cellIndex: 2 })
  await until(() => game.currentPlayer === 'O')
  assert.equal(game.nextBoard, 2)
  o.emit('makeMove', { roomId: 'GRID01', boardIndex: 2, cellIndex: 0 })
  await until(() => game.boards[2][0] === 'O')
})

test('garbage and floods do not take the server down', async () => {
  const s = connect()
  for (const junk of [null, 5, 'x', [], {}, { game: '__proto__', roomId: 'AAAA' }, { game: 'poly', roomId: {}, token: 1 }]) {
    assert.equal((await ask(s, 'room:join', junk)).ok, false)
    s.emit('makeMove', junk); s.emit('joinRoom', junk)
  }
  s.emit('makeMove', { roomId: 'GRID01', boardIndex: 99, cellIndex: -1 })
  const flood = await Promise.all(Array.from({ length: 80 }, () => ask(s, 'room:action', {})))
  assert.ok(flood.some((r) => /Slow down/.test(r.error)))
  const health = await (await fetch(`${url}/health`)).json()
  assert.equal(health.status, 'ok')
})
