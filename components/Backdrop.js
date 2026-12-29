import { useEffect, useRef } from 'react'

const COLS = 44
const ROWS = 26

/** The rolling field of dots behind every page. Plain 2D canvas, 30fps, asleep when hidden. */
export default function Backdrop() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width, height, frame = 0, last = 0

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw(last)
    }

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height)
      const t = time / 900
      const horizon = height * 0.5
      ctx.fillStyle = '#9fd4ff'
      for (let r = 0; r < ROWS; r++) {
        const depth = 1 / (1 + (ROWS - r) * 0.16) // far rows sit close together near the horizon
        const y = horizon + (height * 0.62) * depth
        const size = Math.max(1, depth * 3.4)
        ctx.globalAlpha = 0.05 + depth * 0.42
        for (let c = 0; c < COLS; c++) {
          const x = width / 2 + (c - COLS / 2 + 0.5) * Math.max(width, 900) * 0.062 * depth
          if (x < -4 || x > width + 4) continue
          const lift = (Math.sin(c * 0.45 + t) + Math.sin(r * 0.6 + t * 1.3)) * 26 * depth
          ctx.fillRect(x, y + lift, size, size)
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = (time) => {
      frame = requestAnimationFrame(loop)
      if (time - last < 33) return
      last = time
      draw(time)
    }
    const wake = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden && !still) frame = requestAnimationFrame(loop)
    }

    resize()
    wake()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [])

  return <canvas ref={ref} className="backdrop" aria-hidden="true" />
}
