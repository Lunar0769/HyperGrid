import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Seo from '../Seo'
import Shell from '../Shell'
import ConnectionLoader from '../ConnectionLoader'
import Lobby from './Lobby'
import useGameRoom from '../../hooks/useGameRoom'
import { gameBySlug } from '../../lib/games'
import { getName, saveName } from '../../lib/session'

/** Wraps every room: asks for a name, connects, shows the lobby, then the game. */
export default function RoomPage({ slug, game, soloFrom, LobbyExtra, Game }) {
  const router = useRouter()
  const info = gameBySlug(slug)
  const { roomId } = router.query
  const [name, setName] = useState(null)
  useEffect(() => setName(getName()), [])

  const isSolo = roomId === 'SOLO'
  const code = String(roomId || '').toUpperCase()
  const solo = isSolo ? soloFrom(router.query) : null
  const room = useGameRoom({ game, slug, roomId: router.isReady ? code : null, name, solo })
  const { state, status, message, slow, notice, act } = room

  let body
  if (!router.isReady || name === null) body = <ConnectionLoader message="Loading room" />
  else if (!name) body = <NameGate color={info.color} onSave={(n) => { saveName(n); setName(n) }} code={code} />
  else if (status === 'failed') {
    body = (
      <div className="room-center">
        <div className="room-card">
          <h1>CANNOT OPEN ROOM</h1>
          <p>{message}</p>
          <Link href={`/${slug}`} className="btn-tech-primary btn-accent">BACK TO {info.name}</Link>
        </div>
      </div>
    )
  } else if (!state) {
    body = <ConnectionLoader message={isSolo ? 'Setting up the table' : 'Connecting to server'} detail={slow ? 'Waking the server up. The first connection can take up to a minute.' : undefined} />
  } else if (!state.room.started) body = <Lobby state={state} act={act} info={info} Extra={LobbyExtra} />
  else body = <Game {...room} solo={isSolo} />

  return (
    <Shell name={info.name} tag={isSolo ? 'SOLO' : `ROOM: ${code}`} color={info.color} back={`/${slug}`} backLabel="EXIT"
      status={state?.room.started ? 'GAME.LIVE' : 'GAME.WAITING'} note={name ? `PLAYER: ${name}` : ''}>
      <Seo title={`${info.name} room`} description={info.description} path={`/${slug}`} noindex />
      {body}
      {state && status === 'connecting' && <div className="toast" role="status">Connection lost. Reconnecting…</div>}
      {notice && <div key={notice.id} className="toast" role="alert">{notice.text}</div>}
    </Shell>
  )
}

function NameGate({ onSave, code }) {
  const [value, setValue] = useState('')
  return (
    <div className="room-center">
      <form className="room-card" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSave(value.trim()) }}>
        <h1>JOIN ROOM {code}</h1>
        <div className="input-group-tech">
          <label className="input-label-tech" htmlFor="gate-name">PLAYER.NAME</label>
          <input id="gate-name" className="input-tech" autoFocus maxLength={16} placeholder="Enter your name" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <button className="btn-tech-primary btn-accent" disabled={!value.trim()}>JOIN</button>
      </form>
    </div>
  )
}
