/** Small line drawings for the home page cards. `currentColor` is the game's color. */
const art = {
  hypergrid: <><path d="M44 8v64M68 8v64M24 28h64M24 52h64" /><path d="M29 13l10 10M39 13l-10 10M73 57l10 10M83 57l-10 10" strokeWidth="3" /><circle cx="56" cy="40" r="6" strokeWidth="3" /></>,
  hyperpoly: <><path d="M20 70V34l18-14 18 14v36z" /><path d="M32 70V52h12v18" /><rect x="66" y="42" width="26" height="26" rx="5" /><g fill="currentColor" stroke="none"><circle cx="73" cy="49" r="2.5" /><circle cx="85" cy="49" r="2.5" /><circle cx="79" cy="55" r="2.5" /><circle cx="73" cy="61" r="2.5" /><circle cx="85" cy="61" r="2.5" /></g></>,
  hypermafia: <><path d="M20 42c10 5 62 5 72 0-6-4-12-6-17-7L70 14c-6 4-22 4-28 0l-5 21c-5 1-11 3-17 7z" /><path d="M39 28c10 3 24 3 34 0" /><path d="M36 54h14l-3 8h-8zM62 54h14l-3 8h-8zM50 57h12" /></>,
  hypernames: <><rect x="16" y="14" width="24" height="16" rx="2" /><rect x="46" y="14" width="24" height="16" rx="2" fill="currentColor" fillOpacity=".45" /><rect x="76" y="14" width="20" height="16" rx="2" /><rect x="16" y="36" width="24" height="16" rx="2" fill="currentColor" fillOpacity=".45" /><rect x="46" y="36" width="24" height="16" rx="2" /><rect x="76" y="36" width="20" height="16" rx="2" /><path d="M22 66h40M68 66h8" /></>,
  hyperblocks: <g fill="currentColor" fillOpacity=".35"><rect x="24" y="12" width="16" height="16" /><rect x="24" y="30" width="16" height="16" /><rect x="24" y="48" width="16" height="16" /><rect x="42" y="48" width="16" height="16" /><rect x="60" y="48" width="16" height="16" fillOpacity=".8" /><rect x="60" y="30" width="16" height="16" fillOpacity=".8" /><rect x="78" y="48" width="16" height="16" fillOpacity=".8" /></g>,
  hyperarrows: <g strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 64V40h22V20M34 26l8-8 8 8" /><path d="M58 64V46h30M80 38l8 8-8 8" /><path d="M92 18H66v14" /></g>,
  hypersort: <><path d="M26 12v46a9 9 0 0018 0V12M47 12v46a9 9 0 0018 0V12M68 12v46a9 9 0 0018 0V12" /><g fill="currentColor" stroke="none"><path d="M28 40h14v18a7 7 0 01-14 0z" opacity=".85" /><path d="M49 28h14v30a7 7 0 01-14 0z" opacity=".45" /><path d="M70 50h14v8a7 7 0 01-14 0z" opacity=".7" /></g></>,
  hypermahjong: <><rect x="22" y="16" width="30" height="42" rx="4" /><path d="M26 58v6h30V22h-4" /><rect x="62" y="16" width="30" height="42" rx="4" /><path d="M66 58v6h30V22h-4" /><circle cx="37" cy="37" r="8" /><circle cx="37" cy="37" r="2" fill="currentColor" /><path d="M77 25v24M71 31l12 12M83 31L71 43" /></>
}
export default function GameArt({ slug }) {
  return <svg viewBox="0 0 112 80" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="game-art">{art[slug]}</svg>
}
