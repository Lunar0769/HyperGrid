import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'

const COLORS = {
  red: { background: '#c0392b', borderColor: '#e74c3c', color: '#fff' },
  blue: { background: '#2471a3', borderColor: '#3498db', color: '#fff' },
  neutral: { background: '#4a4a4a', borderColor: '#777', color: '#ddd' },
  assassin: { background: '#111', borderColor: '#e74c3c', color: '#ff6b5b' }
}
const KEY = { red: '#e74c3c', blue: '#3498db', neutral: '#777', assassin: '#fff' }

export default function NamesGame({ state, act, solo }) {
  const router = useRouter()
  const { game: g, room, you } = state
  const seat = room.players.find((p) => p.id === you).seat
  const over = g.phase === 'over'
  const myTurn = !over && seat.team === g.turn && seat.role === (g.phase === 'clue' ? 'spymaster' : 'guesser')
  const guessing = myTurn && g.phase === 'guess'
  const isHost = room.hostId === you
  const teamName = g.turn.toUpperCase()

  let status
  if (over) status = `${g.winner.toUpperCase()} WINS`
  else if (myTurn) status = g.phase === 'clue' ? 'YOUR CLUE' : `YOUR GUESS - ${g.left} LEFT`
  else status = g.phase === 'clue' ? `${teamName} SPYMASTER THINKING` : `${teamName} GUESSING - ${g.left} LEFT`

  return (
    <main className="cn-container">
      <div className="cn-score-bar">
        <div className="cn-score-team red"><span className="cn-score-label">RED</span><span className="cn-score-num">{g.remaining.red}</span></div>
        <div className="cn-turn-indicator" role="status" style={{ color: KEY[over ? g.winner : g.turn] }}>{status}</div>
        <div className="cn-score-team blue"><span className="cn-score-num">{g.remaining.blue}</span><span className="cn-score-label">BLUE</span></div>
      </div>

      <div className="cn-clue-display">
        {g.clue ? <><span className="cn-clue-word">{g.clue.word}</span><span className="cn-clue-num">{g.clue.number}</span></>
          : <span className="cn-clue-explain">{over ? (g.reason === 'assassin' ? 'The assassin was revealed.' : 'Every word was found.') : 'Waiting for a clue'}</span>}
      </div>

      <div className="cn-board">
        {g.board.map((cell, i) => (
          <button
            key={cell.word} type="button" disabled={!guessing || cell.revealed}
            aria-label={cell.revealed ? `${cell.word}, ${cell.role}` : cell.word}
            className={`cn-cell ${cell.revealed ? 'revealed reveal-anim' : ''} ${guessing && !cell.revealed ? 'clickable' : ''}`}
            style={cell.revealed ? COLORS[cell.role] : cell.role ? { borderColor: KEY[cell.role], boxShadow: `inset 0 -4px 0 ${KEY[cell.role]}` } : undefined}
            onClick={() => act('guess', { index: i })}
          >
            <span className="cn-cell-word">{cell.word}</span>
            {cell.role === 'assassin' && <span className="cn-assassin-icon">💀</span>}
          </button>
        ))}
      </div>

      <div className="cn-action-panel">
        {over ? (
          <div className="cn-end-panel">
            <div className="cn-end-icon">{g.reason === 'assassin' ? '💀' : '🏆'}</div>
            <div className="cn-end-title" style={{ color: KEY[g.winner] }}>{g.winner.toUpperCase()} WINS</div>
            {solo ? <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby').then(() => act('start'))}>PLAY AGAIN</button>
              : isHost ? <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby')}>BACK TO LOBBY</button>
              : <p className="cn-end-reason">Waiting for the host…</p>}
            <button type="button" className="mafia-btn mafia-btn-secondary" onClick={() => router.push('/hypernames')}>LEAVE</button>
          </div>
        ) : myTurn && g.phase === 'clue' ? <ClueForm act={act} />
          : guessing ? (
            <div className="cn-guess-panel">
              <div className="cn-guess-info">Pick a word that fits <strong>{g.clue.word}</strong></div>
              <button type="button" className="mafia-btn mafia-btn-secondary" disabled={!g.made} onClick={() => act('endTurn')}>END TURN</button>
            </div>
          ) : (
            <div className="cn-thinking">
              {g.aiTurn && <div className="cn-thinking-dots"><span /><span /><span /></div>}
              <span>{g.aiTurn ? 'The AI is thinking' : `Waiting for ${g.turn}`}</span>
            </div>
          )}
      </div>

      <div className="cn-log" aria-label="Game log">
        {[...g.log].reverse().slice(0, 9).map((e) => <div key={e.id} className="cn-log-entry" style={{ color: KEY[e.team] }}>{e.text}</div>)}
      </div>
    </main>
  )
}

function ClueForm({ act }) {
  const [word, setWord] = useState('')
  const [number, setNumber] = useState(1)
  const input = useRef(null)
  useEffect(() => input.current?.focus({ preventScroll: true }), [])
  return (
    <form className="cn-spymaster-panel" onSubmit={async (e) => { e.preventDefault(); if (word) await act('clue', { word, number }) }}>
      <input ref={input} className="cn-clue-input" placeholder="One word clue" aria-label="Clue word" maxLength={20} value={word} onChange={(e) => setWord(e.target.value.toUpperCase().replace(/[^\p{L}]/gu, ''))} />
      <div className="cn-num-row" role="group" aria-label="How many words">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={n === number} className={`cn-num-btn ${n === number ? 'active' : ''}`} onClick={() => setNumber(n)}>{n}</button>)}
      </div>
      <button className="mafia-btn mafia-btn-primary" disabled={word.length < 2}>GIVE CLUE</button>
    </form>
  )
}
