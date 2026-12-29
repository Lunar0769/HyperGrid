import Head from 'next/head'
import { SITE_URL } from '../lib/config'

/** Title, description, canonical, social cards and JSON-LD for one page. */
export default function Seo({ title, description, path, noindex = false, schema = [] }) {
  const url = SITE_URL + path
  const image = `${SITE_URL}/og.png`
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      {noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="HyperGrid Game Hub" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      {schema.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  )
}

export function gameSchema(game) {
  const url = `${SITE_URL}/${game.slug}`
  return [
    {
      '@type': ['VideoGame', 'WebApplication'],
      name: game.name.replace(/^HYPER(.)(.*)$/, (_, a, b) => `Hyper${a}${b.toLowerCase()}`),
      url, description: game.description, genre: game.genre,
      gamePlatform: 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any',
      playMode: game.kind === 'multiplayer' ? ['MultiPlayer', 'SinglePlayer'] : 'SinglePlayer',
      image: `${SITE_URL}/og.png`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'HyperGrid Game Hub', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: game.tag, item: url }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: game.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    }
  ]
}
