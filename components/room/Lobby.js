import { useState } from 'react'
import Avatar from '../Avatar'

export default function Lobby({ state, act, info, Extra }) {
  const { room, you } = state
  const [copied, setCopied] = useState(false)
  const isHost = room.hostId === you
  const missing = room.min - room.players.length
  const bots = room.players.some((p) => p.isBot)
  const usesBots = room.game !== 'names' // HyperNames fills empty jobs by itself

  const invite = async () => {
    const link = window.location.href.split('?')[0]
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: info.name, url: link })
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {} // the share sheet was dismissed, or the clipboard is blocked
  }

  return (
    <div className="room-center">
      <div className="room-card">
        <h1>{info.name}</h1>
        <div className="room-code">
          <span>ROOM</span><strong>{room.id}</strong>
          <button type="button" className="mafia-btn mafia-btn-secondary sm" onClick={invite}>{copied ? 'LINK COPIED' : 'INVITE'}</button>
        </div>
        <ul className="room-players">
          {room.players.map((p, i) => (
            <li key={p.id}>
              <Avatar name={p.name} index={i} />
              <span className="room-player-name">{p.name}{p.id === you && ' (you)'}</span>
              {p.isBot && <span className="mafia-bot-badge">BOT</span>}
              {p.id === room.hostId && <span className="mafia-host-badge">HOST</span>}
              {!p.isBot && !p.connected && <span className="mafia-bot-badge">AWAY</span>}
              {isHost && p.id !== you && (
                <button type="button" className="mafia-kick-btn" aria-label={`Remove ${p.name}`} onClick={() => act(p.isBot ? 'removeBot' : 'kick', { id: p.id })}>✕</button>
              )}
            </li>
          ))}
        </ul>
        <p className="room-count">{room.players.length}/{room.max} players{missing > 0 && ` • ${missing} more needed`}</p>
        {Extra && <Extra room={room} you={you} isHost={isHost} act={act} />}
        {isHost ? (
          <div className="room-buttons">
            {usesBots && <button type="button" className="mafia-btn mafia-btn-secondary" disabled={room.players.length >= room.max} onClick={() => act('addBot')}>+ ADD BOT</button>}
            {usesBots && <button type="button" className="mafia-btn mafia-btn-secondary" disabled={!bots} onClick={() => act('removeBot')}>− REMOVE BOT</button>}
            <button type="button" className="mafia-btn mafia-btn-primary" disabled={missing > 0} onClick={() => act('start')}>START GAME</button>
          </div>
        ) : <p className="mafia-waiting-msg">Waiting for the host to start…</p>}
      </div>
    </div>
  )
}

/** One lobby setting with a fixed set of values. */
export function Choice({ label, value, values, disabled, onChange }) {
  return (
    <div className="input-group-tech">
      <span className="input-label-tech">{label}</span>
      <div className="choice-row" role="group" aria-label={label}>
        {values.map(([v, text]) => (
          <button key={v} type="button" disabled={disabled} aria-pressed={v === value} className={`choice ${v === value ? 'active' : ''}`} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}
