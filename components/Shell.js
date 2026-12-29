import Link from 'next/link'

/** Header, corner frames and footer shared by every page. */
export default function Shell({ name, tag, color, back = '/', backLabel = 'BACK', onBack, actions, status = 'SYSTEM.READY', note = '', className = '', children }) {
  const corners = <><span className="btn-corner btn-corner-tl" /><span className="btn-corner btn-corner-br" /></>
  return (
    <div className={`home-container-tech ${className}`} style={{ '--accent': color }}>
      <header className="tech-header">
        <div className="tech-header-content">
          <div className="tech-logo">
            <Link href="/" className="tech-logo-text" style={{ color }}>{name}</Link>
            <div className="tech-divider" />
            <span className="tech-est">{tag}</span>
          </div>
          <div className="tech-header-actions">
            {actions}
            {back && (onBack
              ? <button type="button" onClick={onBack} className="btn-tech-header">{corners}{backLabel}</button>
              : <Link href={back} className="btn-tech-header">{corners}{backLabel}</Link>)}
          </div>
        </div>
      </header>
      <div className="corner-frame corner-tl" /><div className="corner-frame corner-tr" />
      <div className="corner-frame corner-bl" /><div className="corner-frame corner-br" />
      {children}
      <footer className="tech-footer">
        <div className="tech-footer-content">
          <div className="tech-status">
            <span className="status-text">{status}</span>
            <div className="status-bars" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="status-bar" style={{ height: `${4 + (i % 4) * 2}px` }} />)}
            </div>
            <span className="status-version">V2.0.0</span>
          </div>
          <div className="tech-render">
            <span className="render-frame">{note}</span>
            <div className="render-dots" aria-hidden="true"><div className="render-dot" /><div className="render-dot render-dot-2" /><div className="render-dot render-dot-3" /></div>
          </div>
        </div>
      </footer>
    </div>
  )
}
