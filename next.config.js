// Public address of the site, used for canonical links, the sitemap and social cards.
// Set NEXT_PUBLIC_SITE_URL when you have a custom domain; Vercel fills in the rest.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:3000')).replace(/\/$/, '')

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true }, // next/image is not used; this turns its public endpoint off
  env: { SITE_URL },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' }
      ]
    }]
  }
}
