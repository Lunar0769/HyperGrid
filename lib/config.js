export const SITE_URL = process.env.SITE_URL
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : 'https://hypergrid-u9d2.onrender.com')
