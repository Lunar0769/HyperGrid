const COLORS = [['#a855f7', '#ec4899'], ['#3b82f6', '#a855f7'], ['#06b6d4', '#3b82f6'], ['#10b981', '#06b6d4'], ['#eab308', '#10b981'], ['#f97316', '#eab308'], ['#ef4444', '#f97316']]

/** Liquid bars, animated by CSS alone. */
export default function ConnectionLoader({ message = 'Connecting to server', detail = 'Please wait' }) {
  return (
    <div className="connect" role="status">
      <div className="connect-bars" aria-hidden="true">
        {COLORS.map(([from, to], i) => <span key={from} style={{ background: `linear-gradient(to top, ${from}, ${to})`, boxShadow: `0 0 20px ${from}80`, animationDelay: `${i * -0.35}s` }} />)}
      </div>
      <p className="connect-message">{message}…</p>
      <p className="connect-detail">{detail}</p>
    </div>
  )
}
