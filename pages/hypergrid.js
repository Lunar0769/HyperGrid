import GameLanding from '../components/GameLanding'

const MODES = [
  { id: 'create', label: 'CREATE ROOM', desc: 'Host a match and share the code', action: 'CREATE ROOM' },
  { id: 'join', label: 'JOIN ROOM', desc: 'Enter a code from a friend', action: 'JOIN ROOM' }
]
const go = (mode, { code, name }) => `/room/${code}?username=${encodeURIComponent(name)}${mode === 'create' ? '&host=true' : ''}`

export default function HyperGridHome() {
  return <GameLanding slug="hypergrid" modes={MODES} go={go} />
}
