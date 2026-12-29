import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Avatar from '../Avatar'
import { useCountdown } from '../../hooks/useGameRoom'

const ROLES = {
  Mafia: { icon: '🔪', color: '#e74c3c', text: 'Remove one villager each night. Stay hidden by day.', ask: 'Choose your target' },
  Detective: { icon: '🔍', color: '#3498db', text: 'Check one player each night to learn their side.', ask: 'Choose who to investigate' },
  Doctor: { icon: '💊', color: '#2ecc71', text: 'Protect one player each night. You may protect yourself.', ask: 'Choose who to protect' },
  Villager: { icon: '👤', color: '#f1c40f', text: 'Watch the votes, talk, and vote out the Mafia.' }
}
const LABELS = { roles: '🎭 Roles dealt', night: '🌙 Night', day: '☀️ Day - discuss', vote: '🗳️ Vote', result: '⚖️ Verdict' }

export default function MafiaGame({ state, act, offset, solo }) {
  const router = useRouter()
  const { game: g, room, you } = state
  const left = useCountdown(g.endsAt, offset)
  const index = (id) => g.players.findIndex((p) => p.id === id)
  const nameOf = (id) => g.players.find((p) => p.id === id)?.name
  const me = g.players[index(you)]
  const role = ROLES[g.role]
  const isHost = room.hostId === you
  const night = g.phase === 'night'
  const living = g.players.filter((p) => p.alive)

  if (g.phase === 'over') {
    return (
      <main className="mafia-gameover">
        <div className="mafia-gameover-card">
          <div className="mafia-gameover-icon">{g.winner === 'mafia' ? '🔪' : '🏆'}</div>
          <h1 className="mafia-gameover-title">{g.winner === 'mafia' ? 'MAFIA WINS' : 'VILLAGERS WIN'}</h1>
          <p className="mafia-gameover-sub">{(g.winner === 'mafia') === (g.role === 'Mafia') ? 'Your side won.' : 'Your side lost.'}</p>
          <div className="mafia-reveal-list">
            {g.players.map((p, i) => (
              <div key={p.id} className="mafia-reveal-item">
                <Avatar name={p.name} index={i} dim={!p.alive} />
                <span className="mafia-reveal-name">{p.name}</span>
                <span className="mafia-reveal-role" style={{ color: ROLES[p.role].color }}>{ROLES[p.role].icon} {p.role}</span>
                {!p.alive && <span className="mafia-dead-tag">DEAD</span>}
              </div>
            ))}
          </div>
          <div className="room-buttons">
            {solo ? <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby').then(() => act('start'))}>PLAY AGAIN</button>
              : isHost && <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby')}>BACK TO LOBBY</button>}
            <button type="button" className="mafia-btn mafia-btn-secondary" onClick={() => router.push('/hypermafia')}>LEAVE</button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <>
      <div className={`mafia-sky ${night ? 'sky-night' : 'sky-day'}`} aria-hidden="true">{night ? <NightSky /> : <DaySky />}</div>
      {(night || g.phase === 'day') && (
        <div key={`${g.phase}${g.round}`} className={`mafia-phase-transition ${night ? 'transition-night' : 'transition-day'}`} aria-hidden="true">
          <div className="phase-transition-icon">{night ? '🌙' : '☀️'}</div>
          <div className="phase-transition-text">{night ? 'NIGHT FALLS' : 'DAY BREAKS'}</div>
        </div>
      )}
      <main className="mafia-game-layout">
        <aside className="mafia-players-panel">
          <div className="mafia-role-card" style={{ borderColor: role.color }}>
            <div className="mafia-role-icon">{role.icon}</div>
            <div className="mafia-role-name" style={{ color: role.color }}>{g.role}</div>
            <div className="mafia-role-desc">{role.text}</div>
          </div>
          <div className="mafia-panel-header">{living.length} ALIVE</div>
          <div className="mafia-players-list">
            {g.players.map((p, i) => (
              <div key={p.id} className={`mafia-player-row ${p.alive ? '' : 'dead'} ${p.id === you ? 'is-me' : ''}`}>
                <Avatar name={p.name} index={i} dim={!p.alive} />
                <div className="mafia-player-info">
                  <span className="mafia-player-name">{p.name}</span>
                  {p.isBot && <span className="mafia-bot-badge">BOT</span>}
                  {p.id === you && <span className="mafia-me-badge">YOU</span>}
                </div>
                <div className="mafia-player-status">
                  {p.role && p.id !== you && <span title={p.role}>{ROLES[p.role].icon}</span>}
                  {!p.alive && <span className="mafia-dead-icon">💀</span>}
                </div>
              </div>
            ))}
          </div>
          {g.findings.length > 0 && (
            <div className="mafia-findings">
              <div className="mafia-panel-header">YOUR CASE FILE</div>
              {g.findings.map((f, i) => <p key={i} style={{ color: f.isMafia ? '#ff7767' : '#6fe3a0' }}>{nameOf(f.id)}: {f.isMafia ? 'MAFIA' : 'not Mafia'}</p>)}
            </div>
          )}
        </aside>

        <section className="mafia-center-panel">
          <div className={`mafia-phase-bar ${night ? 'phase-bar-night' : 'phase-bar-day'}`}>
            <div className="mafia-phase-label" role="status">{LABELS[g.phase]}</div>
            {left !== null && <span className={`phase-clock ${left <= 10 ? 'urgent' : ''}`}>{left}s</span>}
            <div className="mafia-round-label">Round {g.round}</div>
            {isHost && g.phase !== 'roles' && <button type="button" className="mafia-btn mafia-btn-secondary sm" onClick={() => act('skipPhase')}>SKIP</button>}
          </div>

          {g.phase === 'roles' && (
            <div className="mafia-role-reveal">
              <div className="role-reveal-card" style={{ borderColor: role.color }}>
                <div className="role-reveal-icon">{role.icon}</div>
                <div className="role-reveal-name" style={{ color: role.color }}>YOU ARE {g.role === 'Mafia' ? '' : 'THE '}{g.role.toUpperCase()}</div>
                <div className="role-reveal-desc">{role.text}</div>
              </div>
            </div>
          )}

          {night && (me.alive && role.ask ? (
            <Targets title={`${role.icon} ${role.ask}`} chosen={g.myTarget} marks={g.partnerTargets} markLabel="PARTNER"
              players={living.filter((p) => g.role === 'Doctor' || (p.id !== you && !(g.role === 'Mafia' && p.role === 'Mafia')))}
              index={index} onPick={(target) => act('night', { target })} note={g.myTarget ? 'Locked in. You can still change your mind until morning.' : ''} />
          ) : (
            <div className="mafia-night-waiting">
              <div className="mafia-moon">🌙</div>
              <p>{me.alive ? 'You are asleep. Others are not.' : 'You are out of the game. Watch the night unfold.'}</p>
            </div>
          ))}

          {(g.phase === 'day' || g.phase === 'vote') && g.dawn && (
            g.dawn.killed ? <div className="mafia-kill-notice">💀 {nameOf(g.dawn.killed)} was killed last night.</div>
              : <div className="mafia-save-notice">{g.dawn.saved ? '💊 The Doctor stopped an attack last night.' : 'Nobody was killed last night.'}</div>
          )}

          {g.phase === 'vote' && (
            me.alive ? (
              <Targets title="Who should go?" chosen={g.votes[you]} votes={g.votes} nameOf={nameOf} players={living.filter((p) => p.id !== you)} index={index}
                onPick={(target) => act('vote', { target })} skip />
            ) : <VoteBoard votes={g.votes} nameOf={nameOf} />
          )}

          {g.phase === 'result' && g.result && (
            <div className="mafia-result-panel">
              <div className="mafia-result-icon">{g.result.out ? '⚖️' : '🤝'}</div>
              {g.result.out
                ? <h2>{nameOf(g.result.out)} was voted out. They were {g.players[index(g.result.out)].role}.</h2>
                : <h2>No majority. Nobody was voted out.</h2>}
              <VoteBoard votes={g.votes} nameOf={nameOf} />
            </div>
          )}

          {(g.phase === 'day' || g.phase === 'vote') && <Chat g={g} you={you} canTalk={me.alive && g.phase === 'day'} act={act} index={index} nameOf={nameOf} />}
        </section>

        <aside className="mafia-log-panel">
          <div className="mafia-panel-header">GAME LOG</div>
          <div className="mafia-log-list">
            {[...g.log].reverse().map((e) => <div key={e.id} className="mafia-log-entry"><span className="mafia-log-round">R{e.round}</span><span className="mafia-log-msg">{e.text}</span></div>)}
          </div>
        </aside>
      </main>
    </>
  )
}

function Targets({ title, players, chosen, onPick, index, votes, nameOf, marks = [], markLabel, note, skip }) {
  const votersFor = (id) => Object.entries(votes || {}).filter(([, t]) => t === id).map(([v]) => nameOf(v))
  const option = (id, label, avatar) => {
    const voters = votersFor(id)
    return (
      <button key={id} type="button" aria-pressed={chosen === id} className={`mafia-target-btn ${chosen === id ? 'selected' : ''}`} onClick={() => onPick(id)}>
        {avatar}{label}
        {marks.includes(id) && <span className="mafia-vote-count">{markLabel}</span>}
        {voters.length > 0 && <span className="mafia-vote-count" title={voters.join(', ')}>{voters.length} {voters.length === 1 ? 'vote' : 'votes'}</span>}
      </button>
    )
  }
  return (
    <div className="mafia-vote-panel">
      <h2 className="mafia-night-title">{title}</h2>
      <div className="mafia-target-list">
        {players.map((p) => option(p.id, p.name, <Avatar small name={p.name} index={index(p.id)} />))}
        {skip && option('skip', 'Skip vote')}
      </div>
      {note && <p className="mafia-note">{note}</p>}
    </div>
  )
}

function VoteBoard({ votes, nameOf }) {
  return <ul className="vote-board">{Object.entries(votes).map(([v, t]) => <li key={v}>{nameOf(v)} → <b>{t === 'skip' ? 'skip' : nameOf(t)}</b></li>)}</ul>
}

function Chat({ g, you, canTalk, act, index, nameOf }) {
  const [text, setText] = useState('')
  const box = useRef(null)
  const lastId = g.chat[g.chat.length - 1]?.id
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [lastId, g.typing.length])
  const send = async (e) => {
    e.preventDefault()
    if (text.trim() && await act('chat', { text })) setText('')
  }
  return (
    <div className="mafia-chat-area">
      <div className="mafia-chat-messages" ref={box} aria-live="polite">
        {g.chat.length === 0 && <p className="mafia-note">Nobody has spoken yet. Mention a player by name and they will answer.</p>}
        {g.chat.map((m) => (
          <div key={m.id} className={`mafia-chat-msg ${m.playerId === you ? 'mine' : ''}`}>
            <Avatar small name={m.name} index={index(m.playerId)} />
            <span className="mafia-chat-author">{m.name}</span><span className="mafia-chat-text">{m.text}</span>
          </div>
        ))}
        {g.typing.length > 0 && <p className="mafia-note">{g.typing.map(nameOf).join(', ')} {g.typing.length > 1 ? 'are' : 'is'} typing…</p>}
      </div>
      {canTalk && (
        <form className="mafia-chat-input-row" onSubmit={send}>
          <input className="mafia-chat-input" aria-label="Message" value={text} maxLength={200} placeholder="Say something" onChange={(e) => setText(e.target.value)} />
          <button className="mafia-btn mafia-btn-primary sm" disabled={!text.trim()}>SEND</button>
        </form>
      )}
    </div>
  )
}

function NightSky() {
  const stars = useMemo(() => Array.from({ length: 30 }, () => ({
    left: `${Math.random() * 100}%`, top: `${Math.random() * 60}%`, animationDelay: `${Math.random() * 3}s`, animationDuration: `${2 + Math.random() * 2}s`
  })), [])
  return <div className="night-sky-anim">{stars.map((style, i) => <div key={i} className="night-star" style={style} />)}<div className="night-moon" /></div>
}
const DaySky = () => <div className="day-sky-anim"><div className="day-sun" /><div className="day-cloud cloud-1" /><div className="day-cloud cloud-2" /><div className="day-cloud cloud-3" /></div>
