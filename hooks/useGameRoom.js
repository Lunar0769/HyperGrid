import { useCallback, useEffect, useRef, useState } from 'react'
import { SOCKET_URL } from '../lib/config'
import { getToken, didCreate } from '../lib/session'

const ENGINES = {
  poly: () => import('../shared/poly/room').then((m) => m.PolyRoom),
  mafia: () => import('../shared/mafia/room').then((m) => m.MafiaRoom),
  names: () => import('../shared/names/room').then((m) => m.NamesRoom)
}

/**
 * Connects to a room and returns its live state.
 * With `solo`, the room runs inside the browser and no server is involved:
 *   solo = { bots, settings, seat }
 */
export default function useGameRoom({ game, slug, roomId, name, solo }) {
  const [state, setState] = useState(null)
  const [status, setStatus] = useState('connecting') // connecting | joined | failed
  const [message, setMessage] = useState('')
  const [slow, setSlow] = useState(false)
  const [notice, setNotice] = useState(null)
  const send = useRef(null)
  const offset = useRef(0) // server clock minus ours
  const soloKey = solo ? JSON.stringify(solo) : ''

  useEffect(() => {
    if (!roomId || !name) return
    let alive = true
    let cleanup = () => {}
    const receive = (next) => {
      if (!alive) return
      offset.current = next.now - Date.now()
      setState(next)
      setStatus('joined')
    }
    const fail = (text) => { if (alive) { setStatus('failed'); setMessage(text) } }
    setStatus('connecting')

    if (soloKey) {
      const options = JSON.parse(soloKey)
      ENGINES[game]().then((Room) => {
        if (!alive) return
        const room = new Room('SOLO', { onState: (_, next) => receive(structuredClone(next)) })
        const me = room.join({ name, token: getToken() })
        if (options.seat) room.action(me.id, 'seat', options.seat)
        for (let i = 0; i < (options.bots || 0); i++) room.action(me.id, 'addBot')
        if (options.settings) room.action(me.id, 'settings', options.settings)
        room.action(me.id, 'start')
        send.current = (type, payload) => {
          try { room.action(me.id, type, payload); return Promise.resolve({ ok: true }) } catch (err) { return Promise.resolve({ ok: false, error: err.message }) }
        }
        cleanup = () => room.close()
      }).catch(() => fail('The game could not be loaded. Check your connection and refresh.'))
    } else {
      const timer = setTimeout(() => alive && setSlow(true), 4000)
      import('socket.io-client').then(({ io }) => {
        if (!alive) return
        const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'], timeout: 20000 })
        socket.on('connect', () => {
          socket.emit('room:join', { game, roomId, name, token: getToken(), create: didCreate(slug, roomId) }, (reply) => {
            clearTimeout(timer)
            if (!reply.ok) { fail(reply.error); socket.close() }
          })
        })
        socket.on('room:state', receive)
        socket.on('room:closed', ({ message: text }) => { fail(text); socket.close() })
        socket.on('disconnect', () => alive && setStatus((s) => (s === 'failed' ? s : 'connecting')))
        send.current = (type, payload) => new Promise((resolve) => {
          socket.timeout(8000).emit('room:action', { type, payload }, (err, reply) => resolve(err ? { ok: false, error: 'No answer from the server. Try again.' } : reply))
        })
        cleanup = () => { socket.emit('room:leave'); setTimeout(() => socket.close(), 50) }
      }).catch(() => fail('The game could not be loaded. Check your connection and refresh.'))
      const stop = cleanup
      cleanup = () => { clearTimeout(timer); stop() }
    }
    return () => { alive = false; send.current = null; cleanup() }
  }, [game, slug, roomId, name, soloKey])

  // Actions report their own errors as a short notice.
  const act = useCallback(async (type, payload) => {
    const reply = await (send.current?.(type, payload) ?? { ok: false, error: 'Not connected yet.' })
    if (!reply.ok) setNotice({ id: Date.now(), text: reply.error })
    return reply.ok
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 3200)
    return () => clearTimeout(timer)
  }, [notice])

  return { state, status, message, slow, notice, act, offset }
}

/** Whole seconds until `endsAt` (server time), or null. */
export function useCountdown(endsAt, offset) {
  const [left, setLeft] = useState(null)
  useEffect(() => {
    if (!endsAt) return setLeft(null)
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt - Date.now() - offset.current) / 1000)))
    tick()
    const timer = setInterval(tick, 500)
    return () => clearInterval(timer)
  }, [endsAt, offset])
  return left
}
