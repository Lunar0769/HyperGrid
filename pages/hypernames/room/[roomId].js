import RoomPage from '../../../components/room/RoomPage'
import { Choice } from '../../../components/room/Lobby'
import NamesGame from '../../../components/games/NamesGame'

const SEATS = { guess: { team: 'red', role: 'guesser' }, clue: { team: 'red', role: 'spymaster' }, watch: { team: 'watch' } }
const soloFrom = ({ as, level }) => ({ seat: SEATS[as] || SEATS.guess, settings: { level } })

function Extra({ room, you, isHost, act }) {
  const seat = (team, role) => {
    const here = room.players.filter((p) => p.seat.team === team && p.seat.role === role)
    return (
      <button type="button" key={role} className={`seat ${here.some((p) => p.id === you) ? 'active' : ''}`} style={{ '--accent': team === 'red' ? '#e74c3c' : '#3498db' }} onClick={() => act('seat', { team, role })}>
        <b>{team.toUpperCase()} {role === 'spymaster' ? 'SPYMASTER' : 'GUESSERS'}</b>
        <span>{here.map((p) => p.name).join(', ') || 'AI'}</span>
      </button>
    )
  }
  return (
    <>
      <div className="seats">{['red', 'blue'].map((team) => ['spymaster', 'guesser'].map((role) => seat(team, role)))}</div>
      <Choice label="AI SKILL" disabled={!isHost} value={room.settings.level} values={[['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']]} onChange={(level) => act('settings', { level })} />
    </>
  )
}

export default function HyperNamesRoom() {
  return <RoomPage slug="hypernames" game="names" soloFrom={soloFrom} LobbyExtra={Extra} Game={NamesGame} />
}
