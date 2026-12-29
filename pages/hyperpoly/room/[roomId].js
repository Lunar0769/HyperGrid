import RoomPage from '../../../components/room/RoomPage'
import { Choice } from '../../../components/room/Lobby'
import PolyGame from '../../../components/games/PolyGame'

const soloFrom = ({ bots }) => ({ bots: Math.min(3, Math.max(1, Number(bots) || 3)), settings: { rounds: 20 } })
const Extra = ({ room, isHost, act }) => (
  <Choice label="GAME LENGTH" disabled={!isHost} value={room.settings.rounds} values={[[20, '20 ROUNDS'], [40, '40 ROUNDS'], [0, 'LAST ONE LEFT']]} onChange={(rounds) => act('settings', { rounds })} />
)

export default function HyperPolyRoom() {
  return <RoomPage slug="hyperpoly" game="poly" soloFrom={soloFrom} LobbyExtra={Extra} Game={PolyGame} />
}
