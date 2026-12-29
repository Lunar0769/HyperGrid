// Socket glue for every game built on shared/room.js.
const { GameError } = require('../shared/util')
const { PolyRoom } = require('../shared/poly/room')
const { MafiaRoom } = require('../shared/mafia/room')
const { NamesRoom } = require('../shared/names/room')

const GAMES = { poly: PolyRoom, mafia: MafiaRoom, names: NamesRoom }
const MAX_ROOMS = 2000
const rooms = new Map() // "game:CODE" -> room

function openRoom(key, game, roomId) {
  if (rooms.size >= MAX_ROOMS) throw new GameError('The servers are full. Try again in a minute.')
  const sockets = new Map() // playerId -> socket
  const room = new GAMES[game](roomId, {
    onState: (playerId, state) => sockets.get(playerId)?.emit('room:state', state),
    onKick: (playerId) => {
      const socket = sockets.get(playerId)
      sockets.delete(playerId)
      if (socket) { socket.data.seat = null; socket.emit('room:closed', { message: 'The host removed you from the room.' }) }
    },
    onClose: () => rooms.delete(key)
  })
  room.sockets = sockets
  rooms.set(key, room)
  return room
}

function detach(socket, explicit) {
  const seat = socket.data.seat
  socket.data.seat = null
  if (!seat || seat.room.sockets.get(seat.playerId) !== socket) return // replaced by a newer tab
  seat.room.sockets.delete(seat.playerId)
  if (explicit) seat.room.leave(seat.playerId)
  else seat.room.disconnect(seat.playerId)
}

function registerRooms(socket, on) {
  on('room:join', ({ game, roomId, name, token, create }) => {
    if (!Object.hasOwn(GAMES, game)) throw new GameError('Unknown game.')
    const code = String(roomId || '').toUpperCase()
    if (!/^[A-Z0-9]{4,8}$/.test(code)) throw new GameError('That room code is not valid.')
    const key = `${game}:${code}`
    let room = rooms.get(key)
    if (!room) {
      if (!create) throw new GameError('No open room has that code. Check it, or create a new room.')
      room = openRoom(key, game, code)
    }
    detach(socket, true)
    let player
    try {
      player = room.join({ name, token })
    } catch (err) {
      if (!room.players.size) room.close()
      throw err
    }
    room.sockets.set(player.id, socket)
    socket.data.seat = { room, playerId: player.id }
  })

  on('room:action', ({ type, payload }) => {
    const seat = socket.data.seat
    if (!seat) throw new GameError('You are not in a room.')
    seat.room.action(seat.playerId, type, payload)
  })

  on('room:leave', () => detach(socket, true))
  socket.on('disconnect', () => detach(socket, false))
}

module.exports = { registerRooms, rooms }
