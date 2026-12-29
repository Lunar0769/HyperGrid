import GameLanding from '../components/GameLanding'

const MODES = [
  { id: 'solo', label: 'VS BOTS', desc: 'Start right away in your browser', action: 'START GAME', options: { label: 'OPPONENTS', initial: 3, values: [[1, '1 BOT'], [2, '2 BOTS'], [3, '3 BOTS']] } },
  { id: 'create', label: 'CREATE ROOM', desc: 'Play friends, fill up with bots', action: 'CREATE ROOM' },
  { id: 'join', label: 'JOIN ROOM', desc: 'Enter a code from a friend', action: 'JOIN ROOM' }
]
const go = (mode, { code, option }) => `/hyperpoly/room/${mode === 'solo' ? `SOLO?bots=${option}` : code}`

export default function HyperPolyHome() {
  return <GameLanding slug="hyperpoly" modes={MODES} go={go} />
}
