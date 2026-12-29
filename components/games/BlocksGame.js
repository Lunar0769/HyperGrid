import { useCallback, useEffect, useRef, useState } from 'react'
import * as B from '../../shared/puzzles/blocks'
import { loadSave, storeSave } from '../../lib/session'
import s from '../../styles/Puzzles.module.css'

const COLORS = ['', '#ff5b5b', '#ffb020', '#4cd964', '#33c5ff', '#7c83ff', '#e667ff']
const fresh = () => { const board = B.emptyBoard(); return { board, hand: B.deal(board), score: 0, combo: 0, over: false } }

export default function BlocksGame() {
  const [game, setGame] = useState(null)
  const [best, setBest] = useState(0)
  const [drag, setDrag] = useState(null) // { i, x, y, touch, moved }
  const [picked, setPicked] = useState(null) // tap-to-place, also used by the keyboard
  const [flash, setFlash] = useState(null)
  const boardRef = useRef(null)

  useEffect(() => { setGame(loadSave('blocks', null) || fresh()); setBest(loadSave('blocks-best', 0)) }, [])
  useEffect(() => { if (game) storeSave('blocks', game) }, [game])
  useEffect(() => { if (game && game.score > best) { setBest(game.score); storeSave('blocks-best', game.score) } }, [game, best])

  const drop = useCallback((i, x, y) => {
    const piece = game.hand[i]
    if (!piece || !B.fits(game.board, piece, x, y)) return false
    const { board, lines, cleared } = B.place(game.board, piece, x, y)
    const combo = lines ? game.combo + 1 : 0
    const gained = B.points(piece.cells.length, lines, combo)
    let hand = game.hand.map((p, n) => (n === i ? null : p))
    if (!hand.some(Boolean)) hand = B.deal(board)
    setGame({ board, hand, score: game.score + gained, combo, over: B.isStuck(board, hand) })
    if (lines) setFlash({ id: Date.now(), cleared, text: combo > 1 ? `COMBO x${combo}  +${gained}` : `+${gained}` })
    setPicked(null)
    return true
  }, [game])

  // Board cell under the dragged piece's top-left corner.
  const spot = useCallback((d) => {
    const box = boardRef.current.getBoundingClientRect()
    const size = box.width / B.SIZE
    const piece = game.hand[d.i]
    return [Math.round((d.x - box.left) / size - piece.w / 2), Math.round((d.y - (d.touch ? 70 : 0) - box.top) / size - piece.h / 2)]
  }, [game])

  useEffect(() => {
    if (!drag) return
    const move = (e) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6 })
    const up = () => {
      if (drag.moved) drop(drag.i, ...spot(drag))
      else setPicked((p) => (p === drag.i ? null : drag.i))
      setDrag(null)
    }
    const cancel = () => setDrag(null)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel) }
  }, [drag, drop, spot])

  if (!game) return <div className={s.blocksBoard} />
  let ghost = null
  if (drag?.moved) {
    const [x, y] = spot(drag)
    const piece = game.hand[drag.i]
    if (B.fits(game.board, piece, x, y)) ghost = new Set(piece.cells.map(([dx, dy]) => `${x + dx},${y + dy}`))
  }
  const cellSize = boardRef.current ? boardRef.current.clientWidth / B.SIZE : 40

  return (
    <div className={s.stack}>
      <div className={s.stats}><span>SCORE <b>{game.score}</b></span><span>BEST <b>{best}</b></span><button type="button" className="choice" onClick={() => { setGame(fresh()); setPicked(null) }}>RESTART</button></div>
      <div className={s.blocksBoard} ref={boardRef}>
        {game.board.map((row, y) => row.map((c, x) => (
          <button key={`${x},${y}`} type="button" tabIndex={picked === null ? -1 : 0} aria-label={`Row ${y + 1}, column ${x + 1}${c ? ', filled' : ''}`}
            className={`${s.slot} ${c ? s.block : ''} ${ghost?.has(`${x},${y}`) ? s.ghost : ''}`} style={c ? { '--c': COLORS[c] } : ghost ? { '--c': COLORS[game.hand[drag.i].color] } : undefined}
            onClick={() => { if (picked !== null) { const p = game.hand[picked]; drop(picked, x - Math.floor((p.w - 1) / 2), y - Math.floor((p.h - 1) / 2)) } }} />
        )))}
        {flash && <div key={flash.id} className={s.flash} aria-live="polite">{flash.cleared.map(([x, y]) => <i key={`${x},${y}`} style={{ gridColumn: x + 1, gridRow: y + 1 }} />)}<b>{flash.text}</b></div>}
        {game.over && <Overlay title="NO MOVES LEFT" text={`You scored ${game.score}.`} label="PLAY AGAIN" onClick={() => setGame(fresh())} />}
      </div>
      <div className={s.tray}>
        {game.hand.map((p, i) => (
          <button key={i} type="button" disabled={!p || game.over} aria-pressed={picked === i} aria-label={p ? `Piece ${i + 1}, ${p.w} by ${p.h}` : 'Used'}
            className={`${s.trayPiece} ${picked === i ? s.trayPicked : ''} ${p && !B.anywhere(game.board, p) ? s.trayStuck : ''}`}
            onPointerDown={(e) => { if (p && !game.over && e.button === 0) { e.preventDefault(); setDrag({ i, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType !== 'mouse', moved: false }) } }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(picked === i ? null : i) } }}>
            {p && !(drag?.moved && drag.i === i) && <Piece piece={p} size={20} />}
          </button>
        ))}
      </div>
      {drag?.moved && (
        <div className={s.dragging} style={{ left: drag.x, top: drag.y - (drag.touch ? 70 : 0) }}><Piece piece={game.hand[drag.i]} size={cellSize} /></div>
      )}
    </div>
  )
}

const Piece = ({ piece, size }) => (
  <span className={s.piece} style={{ width: piece.w * size, height: piece.h * size }}>
    {piece.cells.map(([x, y]) => <i key={`${x},${y}`} className={s.block} style={{ left: x * size, top: y * size, width: size - 2, height: size - 2, '--c': COLORS[piece.color] }} />)}
  </span>
)

export function Overlay({ title, text, label, onClick }) {
  return <div className={s.overlay} role="status"><h2>{title}</h2><p>{text}</p><button type="button" className="btn-tech-primary btn-accent" onClick={onClick}>{label}</button></div>
}
