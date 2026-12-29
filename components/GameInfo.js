import Link from 'next/link'
import { GAMES } from '../lib/games'

/** How to play, FAQ and links to the other games. Rendered on the server for search engines. */
export default function GameInfo({ game }) {
  return (
    <div className="info-wrap">
      <section>
        <h2>HOW TO PLAY</h2>
        <ol>{game.how.map((step) => <li key={step}>{step}</li>)}</ol>
      </section>
      <section>
        <h2>QUESTIONS</h2>
        <dl>{game.faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
      </section>
      <nav aria-label="More games">
        <h2>MORE GAMES</h2>
        <div className="info-links">
          {GAMES.filter((g) => g.slug !== game.slug).map((g) => (
            <Link key={g.slug} href={`/${g.slug}`} style={{ '--accent': g.color }}>{g.name}<span>{g.tag}</span></Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
