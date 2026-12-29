import GameLanding from '../components/GameLanding'

const MODES = [
  { id: 'solo', label: 'VS BOTS', desc: 'A full village of bots, no waiting', action: 'START GAME', options: { label: 'VILLAGE SIZE', initial: 8, values: [[6, '6'], [8, '8'], [10, '10'], [12, '12']] } },
  { id: 'create', label: 'CREATE ROOM', desc: 'Play friends, fill up with bots', action: 'CREATE ROOM' },
  { id: 'join', label: 'JOIN ROOM', desc: 'Enter a code from a friend', action: 'JOIN ROOM' }
]
const go = (mode, { code, option }) => `/hypermafia/room/${mode === 'solo' ? `SOLO?size=${option}` : code}`

export default function HyperMafiaHome() {
  return (
    <GameLanding slug="hypermafia" modes={MODES} go={go}>
      <div className="mafia-roles-preview">
        {[['🔪', 'MAFIA'], ['🔍', 'DETECTIVE'], ['💊', 'DOCTOR'], ['👤', 'VILLAGER']].map(([icon, label]) => (
          <div key={label} className="role-preview-item"><span className="role-icon">{icon}</span><span className="role-label">{label}</span></div>
        ))}
      </div>
    </GameLanding>
  )
}
