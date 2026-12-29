import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Seo, { gameSchema } from './Seo'
import Shell from './Shell'
import GameInfo from './GameInfo'
import { gameBySlug } from '../lib/games'
import { getName, saveName, newRoomCode, markCreated } from '../lib/session'

/**
 * Landing page for a multiplayer game: pick a mode, enter a name, go.
 * modes: [{ id, label, desc, action, options? }]; go(mode, { code, name, option }) returns the URL.
 */
export default function GameLanding({ slug, modes, go, children }) {
  const game = gameBySlug(slug)
  const router = useRouter()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [modeId, setModeId] = useState(modes[0].id)
  const mode = modes.find((m) => m.id === modeId)
  const [picked, setPicked] = useState({})
  const option = picked[modeId] ?? mode.options?.initial

  useEffect(() => setName(getName()), [])

  const ready = name.trim() && (modeId !== 'join' || code.length >= 4)
  const submit = (e) => {
    e.preventDefault()
    if (!ready) return
    saveName(name.trim())
    const room = modeId === 'join' ? code : newRoomCode()
    if (modeId === 'create') markCreated(slug, room)
    router.push(go(modeId, { code: room, name: name.trim(), option }))
  }

  return (
    <Shell name={game.name} tag={game.tag} color={game.color} note={game.players.toUpperCase()}>
      <Seo title={game.title} description={game.description} path={`/${slug}`} schema={gameSchema(game)} />
      <main className="home-content-tech">
        <div className="content-inner-tech">
          <div className="deco-line-top"><div className="deco-line-short" /><span className="deco-number">{game.number}</span><div className="deco-line-long" /></div>
          <div className="title-section-tech">
            <div className="dither-accent" />
            <h1 className="title-tech" style={{ color: game.color }}>{game.heading[0]}<span className="title-sub-tech">{game.heading[1]}</span></h1>
          </div>
          <div className="description-tech"><p>{game.blurb}</p></div>
          {children}
          <form onSubmit={submit}>
            <div className="mode-grid" role="group" aria-label="Game mode">
              {modes.map((m) => (
                <button key={m.id} type="button" aria-pressed={m.id === modeId} className={`mode-card ${m.id === modeId ? 'active' : ''}`} onClick={() => setModeId(m.id)}>
                  <span className="mode-label">{m.label}</span>
                  <span className="mode-desc">{m.desc}</span>
                </button>
              ))}
            </div>
            <div className="input-section-tech">
              <div className="input-group-tech">
                <label className="input-label-tech" htmlFor="name">PLAYER.NAME</label>
                <input id="name" className="input-tech" placeholder="Enter your name" value={name} maxLength={16} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
              </div>
              {modeId === 'join' && (
                <div className="input-group-tech">
                  <label className="input-label-tech" htmlFor="code">ROOM.ID</label>
                  <input id="code" className="input-tech" placeholder="Enter 6-character code" value={code} maxLength={8} autoComplete="off" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
                </div>
              )}
              {mode.options && (
                <div className="input-group-tech">
                  <span className="input-label-tech">{mode.options.label}</span>
                  <div className="choice-row" role="group" aria-label={mode.options.label}>
                    {mode.options.values.map(([value, label]) => (
                      <button key={value} type="button" aria-pressed={option === value} className={`choice ${option === value ? 'active' : ''}`} onClick={() => setPicked({ ...picked, [modeId]: value })}>{label}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button type="submit" className="btn-tech-primary btn-accent" disabled={!ready}>
              <span className="btn-corner btn-corner-tl" /><span className="btn-corner btn-corner-br" />{mode.action}
            </button>
          </form>
          <GameInfo game={game} />
        </div>
      </main>
    </Shell>
  )
}
