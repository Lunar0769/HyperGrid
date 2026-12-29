import { useEffect, useState } from 'react'
import Link from 'next/link'
import Seo from '../components/Seo'
import Shell from '../components/Shell'
import GameArt from '../components/GameArt'
import { GAMES } from '../lib/games'
import { SITE_URL } from '../lib/config'

const schema = [
  { '@type': 'WebSite', name: 'HyperGrid Game Hub', url: SITE_URL, description: 'Free multiplayer and puzzle games in the browser.' },
  { '@type': 'ItemList', name: 'Games', itemListElement: GAMES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `${SITE_URL}/${g.slug}` })) }
]

let introSeen = false // the intro plays once per visit, not on every return to this page

export default function Home() {
  const [intro] = useState(!introSeen)
  useEffect(() => { introSeen = true }, [])

  return (
    <>
      {/* Drawn over the finished page and faded out by CSS, so it never delays the content. */}
      {intro && (
        <div className="intro" aria-hidden="true">
          <div className="loading-logo-text">HYPERGRID</div>
          <div className="loading-logo-subtitle">GAME HUB</div>
          <div className="intro-bar"><span /></div>
        </div>
      )}
      <Shell name="HYPERGRID" tag="GAME HUB" back={null} status="SYSTEM.ACTIVE" note={`${GAMES.length} GAMES ONLINE`}
        actions={<div className="tech-coords"><span>LAT: 37.7749°</span><div className="tech-dot" /><span>LONG: 122.4194°</span></div>}>
        <Seo
          title="HyperGrid Game Hub - Free Multiplayer & Puzzle Games"
          description="Play free browser games with friends or bots: Ultimate Tic Tac Toe, Mafia, property trading, word clues, block puzzle, color sort and mahjong. No sign-up."
          path="/" schema={schema}
        />
        <main className="home-content-tech">
          <div className="content-inner-tech">
            <div className="deco-line-top"><div className="deco-line-short" /><span className="deco-number">001</span><div className="deco-line-long" /></div>
            <div className="title-section-tech">
              <div className="dither-accent" />
              <h1 className="title-tech">MULTIPLAYER<span className="title-sub-tech">GAME HUB</span></h1>
            </div>
            <div className="description-tech"><p>Free games in your browser. Bring friends, or let the bots fill in. No downloads, no accounts.</p></div>
            <Section title="PLAY TOGETHER" games={GAMES.filter((g) => g.kind === 'multiplayer')} />
            <Section title="TRENDING PUZZLES" games={GAMES.filter((g) => g.kind === 'puzzle')} />
            <div className="deco-line-bottom"><span className="deco-symbol">∞</span><div className="deco-line-long" /><span className="deco-text">HYPERGRID</span></div>
          </div>
        </main>
      </Shell>
    </>
  )
}

function Section({ title, games }) {
  return (
    <section>
      <h2 className="grid-title">{title}</h2>
      <div className="game-grid">
        {games.map((g) => (
          <Link key={g.slug} href={`/${g.slug}`} className="game-card" style={{ '--accent': g.color }}>
            <GameArt slug={g.slug} />
            <div className="game-card-header">
              <h3>{g.name}</h3>
              <span className={`game-badge ${g.badge === 'NEW' ? 'game-badge-new' : g.badge === 'TRENDING' ? 'game-badge-soon' : ''}`}>{g.badge}</span>
            </div>
            <p className="game-description">{g.card}</p>
            <span className="btn-tech-primary btn-accent"><span className="btn-corner btn-corner-tl" /><span className="btn-corner btn-corner-br" />PLAY</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
