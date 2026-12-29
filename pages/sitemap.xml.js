import { GAMES } from '../lib/games'
import { SITE_URL } from '../lib/config'

export default function Sitemap() { return null }

export async function getServerSideProps({ res }) {
  const paths = ['/', ...GAMES.map((g) => `/${g.slug}`)]
  res.setHeader('Content-Type', 'application/xml')
  res.setHeader('Cache-Control', 'public, s-maxage=86400')
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}\n</urlset>`)
  return { props: {} }
}
