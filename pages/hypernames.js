import GameLanding from '../components/GameLanding'

const level = { label: 'AI SKILL', initial: 'medium', values: [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']] }
const MODES = [
  { id: 'guess', label: 'GUESS WORDS', desc: 'The AI gives you clues', action: 'START GAME', options: level },
  { id: 'clue', label: 'GIVE CLUES', desc: 'You are the spymaster', action: 'START GAME', options: level },
  { id: 'watch', label: 'BOT VS BOT', desc: 'Watch two AI teams play', action: 'WATCH', options: level },
  { id: 'create', label: 'CREATE ROOM', desc: 'Up to 8 friends, two teams', action: 'CREATE ROOM' },
  { id: 'join', label: 'JOIN ROOM', desc: 'Enter a code from a friend', action: 'JOIN ROOM' }
]
const go = (mode, { code, option }) => `/hypernames/room/${mode === 'create' || mode === 'join' ? code : `SOLO?as=${mode}&level=${option}`}`

export default function HyperNamesHome() {
  return <GameLanding slug="hypernames" modes={MODES} go={go} />
}
