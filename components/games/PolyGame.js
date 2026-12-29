import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { BOARD, COLORS, SEAT_COLORS, GROUPS } from '../../shared/poly/board'
import * as E from '../../shared/poly/engine'
import { useCountdown } from '../../hooks/useGameRoom'
import { fireVictoryConfetti } from '../Confetti'
import s from '../../styles/Poly.module.css'

const ICONS = { go: '➜', chance: '?', chest: '▣', tax: '$', rail: '🚂', jail: '⛓', parking: 'P', gotojail: '⚠' }
const iconOf = (pos) => (BOARD[pos].type === 'utility' ? (pos === 12 ? '💡' : '🚰') : ICONS[BOARD[pos].type])

// GO sits bottom right and play runs clockwise, like the real thing.
function cellOf(pos) {
  if (pos <= 10) return { gridRow: 11, gridColumn: 11 - pos, side: 'bottom' }
  if (pos < 20) return { gridRow: 21 - pos, gridColumn: 1, side: 'left' }
  if (pos <= 30) return { gridRow: 1, gridColumn: pos - 19, side: 'top' }
  return { gridRow: pos - 29, gridColumn: 11, side: 'right' }
}
// Centre of a space in percent. Corners are 1.5 units wide, the rest 1, for 12 in total.
const track = (i) => ((i === 1 ? 0.75 : i === 11 ? 11.25 : i) / 12) * 100

/** Walk tokens one space at a time instead of teleporting them. */
function useWalking(players) {
  const [shown, setShown] = useState(() => players.map((p) => p.pos))
  const key = players.map((p) => p.pos).join()
  useEffect(() => {
    const target = key.split(',').map(Number)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setInterval(() => {
      setShown((now) => {
        if (now.every((p, i) => p === target[i])) { clearInterval(timer); return now }
        return now.map((p, i) => {
          const ahead = (target[i] - p + 40) % 40
          return still || ahead > 12 ? target[i] : ahead ? (p + 1) % 40 : p
        })
      })
    }, 130)
    return () => clearInterval(timer)
  }, [key])
  return shown
}

export default function PolyGame({ state, act, offset, solo }) {
  const { game: g, room, you } = state
  const seat = g.seats.indexOf(you)
  const me = g.players[seat]
  const mine = g.actor === seat
  const over = g.phase === 'over'
  const [open, setOpen] = useState(null) // space shown in the deed card
  const [trading, setTrading] = useState(false)
  const left = useCountdown(mine ? g.deadline : null, offset)
  const shown = useWalking(g.players)
  const actorName = g.actor !== null ? g.players[g.actor].name : ''
  const canManage = mine && (g.phase === 'roll' || g.phase === 'manage')

  useEffect(() => { if (over && g.ranking[0].seat === seat) fireVictoryConfetti() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!canManage) setTrading(false) }, [canManage])

  return (
    <main className={s.layout}>
      <div className={s.boardWrap}>
        <div className={s.board}>
          {BOARD.map((def, pos) => <Space key={pos} pos={pos} def={def} tile={g.tiles[pos]} active={open === pos} onOpen={() => setOpen(open === pos ? null : pos)} />)}
          <div className={s.center}>
            <div className={s.brand}>HYPERPOLY</div>
            <Dice dice={g.dice} rollId={g.rollId} />
            {g.lastCard
              ? <div className={s.card} key={g.logId}><b>{g.lastCard.deck === 'chance' ? 'CHANCE' : 'COMMUNITY CHEST'}</b>{g.lastCard.text}</div>
              : <p className={s.round}>ROUND {g.round}{g.maxRounds ? ` / ${g.maxRounds}` : ''}</p>}
          </div>
          {g.players.map((p, i) => {
            if (p.out) return null
            const { gridRow, gridColumn } = cellOf(shown[i])
            const spread = [[-1, -1], [1, -1], [-1, 1], [1, 1]][i]
            return (
              <div key={i} className={`${s.token} ${g.turn === i ? s.tokenActive : ''}`} title={p.name}
                style={{ left: `calc(${track(gridColumn)}% + ${spread[0] * 0.55}em)`, top: `calc(${track(gridRow)}% + ${spread[1] * 0.55}em)`, background: SEAT_COLORS[i] }}>{p.name[0].toUpperCase()}</div>
            )
          })}
        </div>
      </div>

      <div className={s.side}>
        <section className={s.panel} aria-live="polite">
          <div className={s.turn}>
            <strong style={{ color: g.actor === null ? undefined : SEAT_COLORS[g.actor] }}>{over ? 'GAME OVER' : mine ? 'YOUR MOVE' : `${actorName} is thinking…`}</strong>
            {left !== null && left <= 30 && <span className={left <= 10 ? s.urgent : ''}>{left}s</span>}
          </div>
          {!over && mine && <Actions g={g} me={me} seat={seat} act={act} onTrade={() => setTrading(true)} />}
          {!mine && g.phase === 'auction' && <AuctionInfo g={g} />}
          {!mine && g.phase === 'trade' && <TradeSummary g={g} trade={g.trade} />}
          {!mine && me?.out && !over && <p className={s.hint}>You are bankrupt. You can watch until the end.</p>}
        </section>

        {open !== null && <Deed g={g} pos={open} seat={seat} canManage={canManage} inDebt={mine && g.phase === 'debt'} act={act} onClose={() => setOpen(null)} />}

        <section className={s.players}>
          {g.players.map((p, i) => <PlayerCard key={i} g={g} p={p} you={i === seat} player={room.players.find((r) => r.id === g.seats[i])} onOpen={setOpen} />)}
        </section>

        <section className={s.log} aria-label="Game log">
          {[...g.log].reverse().slice(0, 14).map((e) => <p key={e.id}><i style={{ background: e.seat === null ? '#666' : SEAT_COLORS[e.seat] }} />{e.text}</p>)}
        </section>
      </div>

      {trading && canManage && <TradeBuilder g={g} seat={seat} onClose={() => setTrading(false)} onSend={async (t) => { if (await act('trade', t)) setTrading(false) }} />}
      {over && <GameOver g={g} seat={seat} solo={solo} isHost={room.hostId === you} act={act} />}
    </main>
  )
}

function Space({ pos, def, tile, active, onOpen }) {
  const { side, ...grid } = cellOf(pos)
  const corner = pos % 10 === 0
  const owner = tile?.owner ?? null
  return (
    <button type="button" className={`${s.space} ${s[side]} ${corner ? s.corner : ''} ${active ? s.active : ''} ${tile?.mortgaged ? s.mortgaged : ''}`}
      style={{ ...grid, '--owner': owner === null ? 'transparent' : SEAT_COLORS[owner] }} onClick={onOpen} aria-label={`${def.name}${def.price ? `, $${def.price}` : ''}`}>
      {def.color && (
        <span className={s.bar} style={{ background: COLORS[def.color] }}>
          {tile.houses === 5 ? <i className={s.hotel} /> : Array.from({ length: tile.houses }).map((_, i) => <i key={i} className={s.house} />)}
        </span>
      )}
      <span className={s.name}>{def.name}</span>
      {!def.color && <span className={s.icon} aria-hidden="true">{iconOf(pos)}</span>}
      {(def.price || def.amount) && <span className={s.price}>${def.price || def.amount}</span>}
    </button>
  )
}

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
function Dice({ dice, rollId }) {
  return (
    <div className={s.dice} role="img" aria-label={dice ? `Dice: ${dice[0]} and ${dice[1]}` : 'Dice'}>
      {(dice || [1, 1]).map((n, i) => (
        <div key={`${rollId}-${i}`} className={`${s.die} ${rollId ? s.rolling : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
          {Array.from({ length: 9 }).map((_, c) => <i key={c} className={PIPS[n].includes(c) ? s.pip : ''} />)}
        </div>
      ))}
    </div>
  )
}

function Actions({ g, me, seat, act, onTrade }) {
  const btn = (label, type, data, extra = {}) => <button key={label} type="button" className={`mafia-btn ${extra.plain ? 'mafia-btn-secondary' : 'mafia-btn-primary'}`} disabled={extra.disabled} onClick={() => act(type, data)}>{label}</button>
  const trade = <button type="button" className="mafia-btn mafia-btn-secondary" disabled={g.tradesThisTurn >= 3} onClick={onTrade}>TRADE</button>

  switch (g.phase) {
    case 'roll':
      return (
        <>
          {me.inJail && <p className={s.hint}>You are in jail. Roll doubles, pay $50 or use a card. Attempt {me.jailTurns + 1} of 3.</p>}
          {!me.inJail && g.doubles > 0 && <p className={s.hint}>Doubles! Roll again.</p>}
          <div className={s.row}>
            {btn('ROLL DICE', 'roll')}
            {me.inJail && btn('PAY $50', 'payJail', {}, { plain: true, disabled: me.cash < 50 })}
            {me.inJail && me.jailCards > 0 && btn('USE CARD', 'jailCard', {}, { plain: true })}
            {trade}
          </div>
        </>
      )
    case 'buy': {
      const def = BOARD[g.offer]
      return (
        <>
          <p className={s.offer}>{def.color && <i style={{ background: COLORS[def.color] }} />}<b>{def.name}</b> ${def.price}</p>
          <div className={s.row}>{btn(`BUY $${def.price}`, 'buy', {}, { disabled: me.cash < def.price })}{btn('AUCTION', 'decline', {}, { plain: true })}</div>
        </>
      )
    }
    case 'auction': {
      const { bid } = g.auction
      const steps = [...new Set([1, 10, 50, 100].map((n) => bid + n))]
      return (
        <>
          <AuctionInfo g={g} />
          <div className={s.row}>{steps.map((n) => btn(`$${n}`, 'bid', { amount: n }, { disabled: n > me.cash }))}{btn('PASS', 'pass', {}, { plain: true })}</div>
        </>
      )
    }
    case 'trade':
      return <><TradeSummary g={g} trade={g.trade} /><div className={s.row}>{btn('ACCEPT', 'accept')}{btn('REJECT', 'reject', {}, { plain: true })}</div></>
    case 'debt':
      return (
        <>
          <p className={s.hint}>You owe <b>${g.debts[0].amount}</b> and have ${me.cash}. Tap your properties to sell houses or mortgage. You can raise ${E.raisable(g, seat)}.</p>
          <div className={s.row}>{btn('GIVE UP', 'bankrupt', {}, { plain: true })}</div>
        </>
      )
    default:
      return (
        <>
          <p className={s.hint}>Tap your properties to build or mortgage, or end your turn.</p>
          <div className={s.row}>{btn('END TURN', 'end')}{trade}</div>
        </>
      )
  }
}

function AuctionInfo({ g }) {
  const { pos, bid, bidder, active } = g.auction
  return (
    <>
      <p className={s.offer}>{BOARD[pos].color && <i style={{ background: COLORS[BOARD[pos].color] }} />}<b>{BOARD[pos].name}</b> auction</p>
      <p className={s.hint}>{bidder === null ? 'No bids yet.' : `${g.players[bidder].name} leads with $${bid}.`} Still in: {active.map((i) => g.players[i].name).join(', ')}</p>
    </>
  )
}

function TradeSummary({ g, trade }) {
  const side = (who, list, cash) => (
    <div><b>{who} gives</b>{list.map((p) => <span key={p}><i style={{ background: COLORS[BOARD[p].color] || '#aaa' }} />{BOARD[p].name}</span>)}{cash > 0 && <span>${cash}</span>}{!list.length && !cash && <span>nothing</span>}</div>
  )
  return <div className={s.trade}>{side(g.players[trade.from].name, trade.give, trade.giveCash)}{side(g.players[trade.to].name, trade.get, trade.getCash)}</div>
}

function PlayerCard({ g, p, you, player, onOpen }) {
  return (
    <div className={`${s.player} ${g.turn === p.seat && !p.out ? s.playerActive : ''} ${p.out ? s.out : ''}`} style={{ '--owner': SEAT_COLORS[p.seat] }}>
      <div className={s.playerTop}><b>{p.name}{you && ' (you)'}</b>{player?.isBot && <span className="mafia-bot-badge">BOT</span>}<strong>{p.out ? 'BANKRUPT' : `$${p.cash}`}</strong></div>
      {!p.out && (
        <div className={s.deeds}>
          {Object.entries(GROUPS).map(([key, group]) => (
            <span key={key}>{group.map((pos) => {
              const own = g.tiles[pos].owner === p.seat
              return <button key={pos} type="button" tabIndex={own ? 0 : -1} aria-label={own ? BOARD[pos].name : undefined} aria-hidden={!own} title={own ? BOARD[pos].name : undefined} style={{ background: own ? COLORS[key] || '#cfcfcf' : undefined, opacity: g.tiles[pos].mortgaged ? 0.35 : 1 }} onClick={() => own && onOpen(pos)} />
            })}</span>
          ))}
        </div>
      )}
      {(p.inJail || p.jailCards > 0) && !p.out && <small>{p.inJail && 'In jail. '}{p.jailCards > 0 && `Jail cards: ${p.jailCards}`}</small>}
    </div>
  )
}

function Deed({ g, pos, seat, canManage, inDebt, act, onClose }) {
  const def = BOARD[pos]
  const tile = g.tiles[pos]
  const own = tile?.owner === seat
  const lines = def.type === 'street' ? [['Rent', def.rents[0]], ['Full set', def.rents[0] * 2], ...[1, 2, 3, 4].map((n) => [`${n} house${n > 1 ? 's' : ''}`, def.rents[n]]), ['Hotel', def.rents[5]]]
    : def.type === 'rail' ? [['1 railroad', 25], ['2 railroads', 50], ['3 railroads', 100], ['4 railroads', 200]]
    : def.type === 'utility' ? [['1 utility', '4x dice'], ['Both utilities', '10x dice']] : []
  const button = (label, type, ok) => <button key={type} type="button" className="mafia-btn mafia-btn-secondary sm" disabled={!ok} onClick={() => act(type, { pos })}>{label}</button>
  return (
    <section className={s.deed}>
      <header style={{ background: COLORS[def.color] || '#ddd' }}><b>{def.name}</b><button type="button" aria-label="Close" onClick={onClose}>✕</button></header>
      <div className={s.deedBody}>
        {lines.map(([label, value], i) => <p key={label} className={def.type === 'street' && tile.houses > 0 && i === tile.houses + 1 ? s.now : ''}><span>{label}</span><span>{typeof value === 'number' ? `$${value}` : value}</span></p>)}
        {def.houseCost && <p><span>House cost</span><span>${def.houseCost}</span></p>}
        {!def.price && <p>{{ go: 'Collect $200 when you pass.', tax: `Pay $${def.amount}.`, jail: 'Just visiting, unless you were sent here.', parking: 'A free rest.', gotojail: 'Go straight to jail.', chance: 'Draw a Chance card.', chest: 'Draw a Community Chest card.' }[def.type]}</p>}
        {tile && <p className={s.hint}>{tile.owner === null ? `For sale at $${def.price}` : `Owned by ${g.players[tile.owner].name}${tile.mortgaged ? ', mortgaged' : ''}`}</p>}
        {own && (canManage || inDebt) && (
          <div className={s.row}>
            {def.type === 'street' && canManage && button(`BUILD $${def.houseCost}`, 'build', E.canBuild(g, seat, pos))}
            {def.type === 'street' && tile.houses > 0 && button(`SELL +$${def.houseCost / 2}`, 'sell', E.canSell(g, seat, pos))}
            {tile.mortgaged ? canManage && button(`LIFT $${E.unmortgageCost(pos)}`, 'unmortgage', E.canUnmortgage(g, seat, pos)) : button(`MORTGAGE +$${E.mortgageValue(pos)}`, 'mortgage', E.canMortgage(g, seat, pos))}
          </div>
        )}
      </div>
    </section>
  )
}

function TradeBuilder({ g, seat, onClose, onSend }) {
  const rivals = g.players.filter((p) => !p.out && p.seat !== seat)
  const [to, setTo] = useState(rivals[0].seat)
  const [give, setGive] = useState([])
  const [get, setGet] = useState([])
  const [giveCash, setGiveCash] = useState(0)
  const [getCash, setGetCash] = useState(0)
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  const toggle = (list, set, pos) => set(list.includes(pos) ? list.filter((p) => p !== pos) : [...list, pos])
  const column = (title, who, list, set, cash, setCash) => (
    <div>
      <h3>{title}</h3>
      <div className={s.pickList}>
        {E.ownedBy(g, who).filter((p) => E.canTradeTile(g, who, p)).map((p) => (
          <label key={p}><input type="checkbox" checked={list.includes(p)} onChange={() => toggle(list, set, p)} /><i style={{ background: COLORS[BOARD[p].color] || '#cfcfcf' }} />{BOARD[p].name}</label>
        ))}
        {!E.ownedBy(g, who).length && <p className={s.hint}>No properties yet</p>}
      </div>
      <label className={s.cash}>Cash $<input type="number" min="0" max={g.players[who].cash} step="10" value={cash} onChange={(e) => setCash(Math.max(0, Math.min(g.players[who].cash, Math.floor(Number(e.target.value) || 0))))} /></label>
    </div>
  )
  return (
    <dialog ref={dialog} className={s.dialog} onClose={onClose}>
      <h2>OFFER A TRADE</h2>
      <div className={s.row}>{rivals.map((p) => <button key={p.seat} type="button" aria-pressed={to === p.seat} className={`choice ${to === p.seat ? 'active' : ''}`} onClick={() => { setTo(p.seat); setGet([]); setGetCash(0) }}>{p.name}</button>)}</div>
      <div className={s.columns}>{column('YOU GIVE', seat, give, setGive, giveCash, setGiveCash)}{column('YOU GET', to, get, setGet, getCash, setGetCash)}</div>
      <div className={s.row}>
        <button type="button" className="mafia-btn mafia-btn-primary" disabled={!give.length && !get.length} onClick={() => onSend({ to, give, get, giveCash, getCash })}>SEND OFFER</button>
        <button type="button" className="mafia-btn mafia-btn-secondary" onClick={() => dialog.current.close()}>CANCEL</button>
      </div>
    </dialog>
  )
}

function GameOver({ g, seat, solo, isHost, act }) {
  const router = useRouter()
  return (
    <div className={s.over} role="dialog" aria-label="Game over">
      <div className="room-card">
        <h1>{g.ranking[0].seat === seat ? '🏆 YOU WIN' : `${g.ranking[0].name} WINS`}</h1>
        <ol className={s.ranking}>{g.ranking.map((r) => <li key={r.seat}><i style={{ background: SEAT_COLORS[r.seat] }} /><span>{r.name}</span><b>{r.out ? 'bankrupt' : `$${r.worth}`}</b></li>)}</ol>
        <div className="room-buttons">
          {solo ? <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby').then(() => act('start'))}>PLAY AGAIN</button>
            : isHost && <button type="button" className="mafia-btn mafia-btn-primary" onClick={() => act('lobby')}>BACK TO LOBBY</button>}
          <button type="button" className="mafia-btn mafia-btn-secondary" onClick={() => router.push('/hyperpoly')}>LEAVE</button>
        </div>
      </div>
    </div>
  )
}
