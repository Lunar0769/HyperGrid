import { useEffect, useMemo, useState } from 'react'
import * as A from '../../shared/puzzles/arrows'
import { loadSave, storeSave } from '../../lib/session'
import { Overlay } from './BlocksGame'
import s from '../../styles/Puzzles.module.css'

const COLORS = ['#b388ff', '#33c5ff', '#4cd964', '#ffb020', '#ff6f91', '#f4f4f4']
const mid = (n) => n * 10 + 5

export default function ArrowsGame() {
  const [level, setLevel] = useState(null)
  const [gone, setGone] = useState([]) // removed arrow ids, in order
  const [lives, setLives] = useState(3)
  const [bump, setBump] = useState(null) // the last blocked arrow
  const [hint, setHint] = useState(null)
  const puzzle = useMemo(() => (level ? A.generate(level) : null), [level])

  useEffect(() => setLevel(loadSave('arrows-level', 1)), [])
  useEffect(() => { if (level) storeSave('arrows-level', level) }, [level])

  if (!puzzle) return <div className={s.arrowBoard} />
  const left = puzzle.arrows.filter((a) => !gone.includes(a.id))
  const reset = () => { setGone([]); setLives(3); setBump(null); setHint(null) }

  const tap = (arrow) => {
    if (!lives || gone.includes(arrow.id)) return
    setHint(null)
    const hit = A.blocker(puzzle.size, left, arrow)
    if (hit) { setBump({ id: arrow.id, by: hit.id, n: Date.now() }); setLives(lives - 1) } else setGone([...gone, arrow.id])
  }

  return (
    <div className={s.stack}>
      <div className={s.stats}>
        <span>LEVEL <b>{level}</b></span><span>LEFT <b>{left.length}</b></span>
        <span aria-label={`${lives} lives`}>{[1, 2, 3].map((n) => <i key={n} className={n <= lives ? s.life : s.lifeGone}>♥</i>)}</span>
        <button type="button" className="choice" onClick={() => setHint(left.find((a) => !A.blocker(puzzle.size, left, a))?.id)}>HINT</button>
        <button type="button" className="choice" onClick={reset}>RESTART</button>
      </div>
      <div className={s.arrowBoard}>
        <svg viewBox={`0 0 ${puzzle.size * 10} ${puzzle.size * 10}`} key={level}>
          {Array.from({ length: puzzle.size ** 2 }, (_, i) => <circle key={i} cx={mid(i % puzzle.size)} cy={mid(Math.floor(i / puzzle.size))} r=".6" fill="rgba(255,255,255,.22)" />)}
          {puzzle.arrows.map((a) => <Arrow key={a.id} arrow={a} size={puzzle.size} leaving={gone.includes(a.id)} bumped={bump?.id === a.id ? bump.n : 0} blocking={bump?.by === a.id ? bump.n : 0} hinted={hint === a.id} onTap={() => tap(a)} />)}
        </svg>
        {!left.length && <Overlay title="BOARD CLEAR" text={`Level ${level} done with ${lives} ${lives === 1 ? 'life' : 'lives'} left.`} label="NEXT LEVEL" onClick={() => { reset(); setLevel(level + 1) }} />}
        {!lives && left.length > 0 && <Overlay title="OUT OF LIVES" text="Look for an arrow with a clear path to the edge." label="TRY AGAIN" onClick={reset} />}
      </div>
    </div>
  )
}

function Arrow({ arrow, size, leaving, bumped, blocking, hinted, onTap }) {
  const [dx, dy] = A.DIRS[arrow.dir]
  const [hx, hy] = arrow.cells[0]
  const length = (arrow.cells.length - 1) * 10
  const travel = length + size * 10 + 20
  // The path runs tail -> head -> off the board; sliding the dash along it moves the arrow like a snake.
  const body = [...arrow.cells].reverse().map(([x, y]) => `${mid(x)},${mid(y)}`).join(' L')
  const path = `M${body} L${mid(hx) + dx * travel},${mid(hy) + dy * travel}`
  const move = { transition: `all ${0.25 + travel / 450}s cubic-bezier(.5,0,.8,.6)` }
  const color = COLORS[arrow.color]
  return (
    <g role="button" tabIndex={leaving ? -1 : 0} aria-label={`Arrow pointing ${['up', 'right', 'down', 'left'][arrow.dir]}, row ${hy + 1}, column ${hx + 1}`}
      className={`${s.arrow} ${leaving ? s.leaving : ''} ${hinted ? s.hinted : ''}`} onClick={onTap}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap() } }}>
      <g key={bumped || blocking || 'still'} className={bumped ? s.bumped : blocking ? s.blocking : ''} style={{ '--dx': `${dx * 3}px`, '--dy': `${dy * 3}px` }}>
        <path d={`M${body}`} fill="none" stroke="transparent" strokeWidth="9" strokeLinecap="round" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={`${length} ${travel * 3}`} strokeDashoffset={leaving ? -travel : 0} style={move} />
        <g style={{ ...move, transform: leaving ? `translate(${dx * travel}px, ${dy * travel}px)` : 'none' }}>
          <path d="M-3.6,1.4 L0,-3.8 L3.6,1.4 Z" fill={color} stroke={color} strokeWidth="1" strokeLinejoin="round" transform={`translate(${mid(hx)} ${mid(hy)}) rotate(${arrow.dir * 90})`} />
        </g>
      </g>
    </g>
  )
}
