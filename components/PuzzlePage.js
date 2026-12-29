import Seo, { gameSchema } from './Seo'
import Shell from './Shell'
import GameInfo from './GameInfo'
import { gameBySlug } from '../lib/games'

/** Frame for the solo puzzles: the game first, the guide below it. */
export default function PuzzlePage({ slug, children }) {
  const game = gameBySlug(slug)
  return (
    <Shell name={game.name} tag={game.tag} color={game.color} note="SAVED ON THIS DEVICE">
      <Seo title={game.title} description={game.description} path={`/${slug}`} schema={gameSchema(game)} />
      <main className="puzzle-main">
        <h1 className="puzzle-title">{game.heading.join(' ')}</h1>
        <div className="puzzle-stage">{children}</div>
        <GameInfo game={game} />
      </main>
    </Shell>
  )
}
