const { createServer } = require('http')
const { Server } = require('socket.io')
const { GameError } = require('./shared/util')
const { registerHyperGrid, gridRooms } = require('./server/hypergrid')
const { registerRooms, rooms } = require('./server/rooms')

const PORT = process.env.PORT || 3001
// Comma-separated list, e.g. "https://hypergrid.example,https://www.hypergrid.example".
// Unset means any site may connect; no cookies or accounts are involved.
const origins = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)

const httpServer = createServer((req, res) => {
  if (req.url === '/' || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ status: 'ok', uptime: Math.round(process.uptime()), rooms: rooms.size + gridRooms.size, players: io.engine.clientsCount }))
    return
  }
  res.writeHead(404)
  res.end('Not found')
})

const io = new Server(httpServer, {
  cors: { origin: origins.length ? origins : true, methods: ['GET', 'POST'] },
  maxHttpBufferSize: 16 * 1024, // no legitimate message is anywhere near this
  serveClient: false
})

io.on('connection', (socket) => {
  // Token bucket: bursts of 30, then 15 messages a second.
  let tokens = 30
  let last = Date.now()

  const on = (event, handler) => socket.on(event, (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {}
    const now = Date.now()
    tokens = Math.min(30, tokens + ((now - last) / 1000) * 15)
    last = now
    if (tokens < 1) return reply({ ok: false, error: 'Slow down a little.' })
    tokens--
    try {
      handler(data && typeof data === 'object' ? data : {})
      reply({ ok: true })
    } catch (err) {
      if (!(err instanceof GameError)) console.error(`[${event}]`, err)
      reply({ ok: false, error: err instanceof GameError ? err.message : 'Something went wrong.' })
    }
  })

  registerHyperGrid(io, socket, on)
  registerRooms(socket, on)
})

httpServer.listen(PORT, () => console.log(`HyperGrid server listening on ${PORT}`))

const shutdown = () => { io.close(); setTimeout(() => process.exit(0), 3000).unref() }
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
