import '../styles/globals.css'
import Backdrop from '../components/Backdrop'
import { Analytics } from '@vercel/analytics/next'

export default function App({ Component, pageProps }) {
  return (
    <>
      <Backdrop />
      <Component {...pageProps} />
      <Analytics />
    </>
  )
}
