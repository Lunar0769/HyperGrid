import RoomPage from '../../../components/room/RoomPage'
import { Choice } from '../../../components/room/Lobby'
import MafiaGame from '../../../components/games/MafiaGame'

const soloFrom = ({ size }) => ({ bots: Math.min(12, Math.max(4, Number(size) || 8)) - 1 })
function Extra({ room, isHost, act }) {
  const row = (label, key, values) => (
    <Choice label={label} disabled={!isHost} value={room.settings[key]} values={values.map((v) => [v, `${v}s`])} onChange={(v) => act('settings', { [key]: v })} />
  )
  return <>{row('NIGHT', 'nightTime', [15, 30, 60])}{row('DISCUSSION', 'dayTime', [30, 60, 120, 180])}{row('VOTING', 'voteTime', [15, 30, 60])}</>
}

export default function HyperMafiaRoom() {
  return <RoomPage slug="hypermafia" game="mafia" soloFrom={soloFrom} LobbyExtra={Extra} Game={MafiaGame} />
}
