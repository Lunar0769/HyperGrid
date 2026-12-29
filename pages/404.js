import Link from 'next/link'
import Seo from '../components/Seo'
import Shell from '../components/Shell'

export default function NotFound() {
  return (
    <Shell name="HYPERGRID" tag="GAME HUB" status="SIGNAL.LOST">
      <Seo title="Page not found | HyperGrid" description="This page does not exist." path="/404" noindex />
      <main className="room-center">
        <div className="room-card">
          <h1>404 / OFF THE GRID</h1>
          <p>There is nothing at this address.</p>
          <Link href="/" className="btn-tech-primary">SEE ALL GAMES</Link>
        </div>
      </main>
    </Shell>
  )
}
