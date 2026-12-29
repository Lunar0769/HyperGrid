import { useEffect, useMemo, useState } from 'react'
import * as M from '../../shared/puzzles/mahjong'
import { loadSave, storeSave } from '../../lib/session'
import { fireVictoryConfetti } from '../Confetti'
import { Overlay } from './BlocksGame'
import s from '../../styles/Puzzles.module.css'

const NUMERALS = '一二三四五六七八九'
const HONORS = [['東', 'E'], ['南', 'S'], ['西', 'W'], ['北', 'N'], ['中', '', '#c0262d'], ['發', '', '#1b7f3b'], ['梅', '1', '#b0307a'], ['蘭', '2', '#3f51b5'], ['菊', '3', '#c77700']]
const SPOTS = {
  1: [[1, 1]], 2: [[1, 0], [1, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]], 7: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  8: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]], 9: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]
}
const faceName = (f) => (f < 9 ? `${f + 1} dots` : f < 18 ? `${f - 8} bamboo` : f < 27 ? `${f - 17} characters` : ['east', 'south', 'west', 'north', 'red dragon', 'green dragon', 'plum', 'orchid', 'chrysanthemum'][f - 27])

function Face({ face }) {
  if (face < 18) {
    const n = (face % 9) + 1
    const dots = face < 9
    const tint = (i) => (dots ? ['#1f5fbf', '#c0262d', '#1b7f3b'][(i + n) % 3] : i === 4 ? '#c0262d' : '#1b7f3b')
    return (
      <svg viewBox="0 0 30 40" aria-hidden="true">
        {SPOTS[n].map(([x, y], i) => (dots
          ? <g key={i} transform={`translate(${6 + x * 9} ${8 + y * 12})`}><circle r={n === 1 ? 9 : 4.1} fill={tint(i)} /><circle r={n === 1 ? 5.5 : 2.2} fill="none" stroke="#fff" strokeWidth="1" /></g>
          : <g key={i} transform={`translate(${6 + x * 9} ${8 + y * 12})`}><rect x="-1.9" y="-5" width="3.8" height="10" rx="1.7" fill={tint(i)} /><path d="M-2.4 0h4.8" stroke="#fff" strokeWidth=".9" /></g>))}
      </svg>
    )
  }
  if (face < 27) return <span className={s.glyph}><b>{NUMERALS[face - 18]}</b><b style={{ color: '#c0262d' }}>萬</b></span>
  const [glyph, mark, color] = HONORS[face - 27]
  return <span className={`${s.glyph} ${s.honor}`} style={{ color }}><b>{glyph}</b>{mark && <small>{mark}</small>}</span>
}

const start = (layout) => ({ layout, tiles: M.deal(layout), past: [] })

export default function MahjongGame() {
  const [game, setGame] = useState(null)
  const [picked, setPicked] = useState(null)
  const [hint, setHint] = useState([])

  useEffect(() => setGame(loadSave('mahjong', null) || start('gate')), [])
  useEffect(() => { if (game) storeSave('mahjong', game) }, [game])

  const free = useMemo(() => new Set(game ? game.tiles.filter((t) => !t.gone && M.isFree(t, game.tiles)).map((t) => t.id) : []), [game])
  const left = game ? game.tiles.filter((t) => !t.gone).length : 0
  const pair = useMemo(() => (game ? M.findPair(game.tiles) : null), [game])
  useEffect(() => { if (game && !left) fireVictoryConfetti() }, [game, left])
  if (!game) return <div className={s.mahjong} />

  const newGame = (layout) => { setGame(start(layout)); setPicked(null); setHint([]) }
  const tap = (tile) => {
    if (!free.has(tile.id)) return
    setHint([])
    const other = game.tiles.find((t) => t.id === picked)
    if (other && other.id !== tile.id && other.face === tile.face) {
      setGame({ ...game, tiles: game.tiles.map((t) => (t.id === tile.id || t.id === picked ? { ...t, gone: true } : t)), past: [...game.past, [tile.id, picked]] })
      setPicked(null)
    } else setPicked(picked === tile.id ? null : tile.id)
  }
  const undo = () => {
    const last = game.past[game.past.length - 1]
    setGame({ ...game, tiles: game.tiles.map((t) => (last.includes(t.id) ? { ...t, gone: false } : t)), past: game.past.slice(0, -1) })
    setPicked(null)
  }
  const shuffleRest = () => { const tiles = M.reshuffle(game.tiles); if (tiles) setGame({ ...game, tiles, past: [] }); setPicked(null); setHint([]) }

  const width = Math.max(...game.tiles.map((t) => t.x)) + 2
  const height = Math.max(...game.tiles.map((t) => t.y)) + 2
  return (
    <div className={`${s.stack} ${s.wide}`}>
      <div className={s.stats}>
        <span>TILES <b>{left}</b></span>
        {Object.entries(M.LAYOUTS).map(([key, l]) => <button key={key} type="button" aria-pressed={game.layout === key} className={`choice ${game.layout === key ? 'active' : ''}`} onClick={() => newGame(key)}>{l.name.toUpperCase()}</button>)}
        <button type="button" className="choice" disabled={!pair} onClick={() => setHint(pair.map((t) => t.id))}>HINT</button>
        <button type="button" className="choice" disabled={!game.past.length || !left} onClick={undo}>UNDO</button>
        <button type="button" className="choice" disabled={!left} onClick={shuffleRest}>SHUFFLE</button>
      </div>
      <div className={s.mahjong} style={{ '--w': width, '--h': height }}>
        {game.tiles.map((t) => !t.gone && (
          <button key={t.id} type="button" tabIndex={free.has(t.id) ? 0 : -1} aria-disabled={!free.has(t.id)} aria-pressed={picked === t.id} aria-label={`${faceName(t.face)}${free.has(t.id) ? '' : ', blocked'}`}
            className={`${s.tile} ${free.has(t.id) ? s.free : ''} ${picked === t.id ? s.tilePicked : ''} ${hint.includes(t.id) ? s.tileHint : ''}`}
            style={{ '--x': t.x, '--y': t.y, '--z': t.z, zIndex: t.z * 1000 + t.y * 30 - t.x + 100 }} onClick={() => tap(t)}><Face face={t.face} /></button>
        ))}
        {!left && <Overlay title="BOARD CLEAR" text="Every tile matched." label="NEW DEAL" onClick={() => newGame(game.layout)} />}
        {left > 0 && !pair && <Overlay title="NO PAIRS LEFT" text="Shuffle the remaining tiles, or undo from the bar above." label="SHUFFLE" onClick={shuffleRest} />}
      </div>
    </div>
  )
}
