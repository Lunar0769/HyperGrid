import { useEffect, useMemo, useState } from 'react'
import * as S from '../../shared/puzzles/sort'
import { loadSave, storeSave } from '../../lib/session'
import { Overlay } from './BlocksGame'
import s from '../../styles/Puzzles.module.css'

const COLORS = ['#ff4d4d', '#3d8bff', '#ffd23f', '#35d07f', '#b15cff', '#ff8a2b', '#36d6e7', '#ff7ac0', '#a5673f', '#c6f04d', '#8d99ae', '#f5f5f5']
const NAMES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'cyan', 'pink', 'brown', 'lime', 'gray', 'white']

export default function SortGame() {
  const [level, setLevel] = useState(null)
  const start = useMemo(() => (level ? S.generate(level) : null), [level])
  const [history, setHistory] = useState([]) // every position so far
  const [picked, setPicked] = useState(null)
  const [hint, setHint] = useState(null)
  const [shake, setShake] = useState(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => setLevel(loadSave('sort-level', 1)), [])
  useEffect(() => { if (start) { setHistory([start]); setPicked(null); setHint(null); setStuck(false); storeSave('sort-level', level) } }, [start, level])

  if (!history.length) return <div className={s.tubes} />
  const tubes = history[history.length - 1]
  const solved = S.isSolved(tubes)

  const tap = (i) => {
    setHint(null)
    setStuck(false)
    if (picked === null) { if (tubes[i].length && !S.isDone(tubes[i])) setPicked(i); return }
    if (picked !== i) {
      if (S.canPour(tubes, picked, i)) setHistory([...history, S.pour(tubes, picked, i).tubes])
      else setShake({ i, n: Date.now() })
    }
    setPicked(null)
  }
  const undo = () => { setHistory(history.slice(0, -1)); setPicked(null); setStuck(false) }
  const askHint = () => { setPicked(null); const path = S.solve(tubes); if (path?.length) setHint(path[0]); else setStuck(true) }

  return (
    <div className={s.stack}>
      <div className={s.stats}>
        <span>LEVEL <b>{level}</b></span><span>POURS <b>{history.length - 1}</b></span>
        <button type="button" className="choice" disabled={history.length < 2 || solved} onClick={undo}>UNDO</button>
        <button type="button" className="choice" disabled={solved} onClick={askHint}>HINT</button>
        <button type="button" className="choice" onClick={() => { setHistory([start]); setPicked(null); setHint(null); setStuck(false) }}>RESTART</button>
      </div>
      <p className={s.note} role="status">{stuck ? 'No solution from here. Undo a few pours.' : hint ? 'Pour from the lit tube marked 1 into 2.' : ' '}</p>
      <div className={s.tubes} style={{ '--per-row': Math.ceil(tubes.length / (tubes.length > 6 ? 2 : 1)) }}>
        {tubes.map((tube, i) => (
          <button key={`${i}-${shake?.i === i ? shake.n : ''}`} type="button" aria-pressed={picked === i}
            aria-label={`Tube ${i + 1}: ${tube.length ? [...tube].reverse().map((c) => NAMES[c]).join(', ') : 'empty'}`}
            className={`${s.tube} ${picked === i ? s.lifted : ''} ${shake?.i === i ? s.shake : ''} ${hint?.includes(i) ? s.tubeHint : ''} ${S.isDone(tube) ? s.tubeDone : ''}`} onClick={() => tap(i)}>
            {Array.from({ length: S.CAPACITY }, (_, n) => <i key={n} style={{ height: n < tube.length ? '22%' : 0, background: COLORS[tube[n]], '--c': COLORS[tube[n]] }} className={n === tube.length - 1 ? s.surface : ''} />)}
            {hint?.includes(i) && <b>{hint.indexOf(i) + 1}</b>}
          </button>
        ))}
        {solved && <Overlay title="ALL SORTED" text={`Level ${level} in ${history.length - 1} pours.`} label="NEXT LEVEL" onClick={() => setLevel(level + 1)} />}
      </div>
    </div>
  )
}
