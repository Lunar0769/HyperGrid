import { SITE_URL } from '../lib/config'

export default function Robots() { return null }

export async function getServerSideProps({ res }) {
  res.setHeader('Content-Type', 'text/plain')
  res.setHeader('Cache-Control', 'public, s-maxage=86400')
  // Rooms are left crawlable on purpose: they carry a noindex tag that crawlers must be able to read.
  res.end(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
  return { props: {} }
}
