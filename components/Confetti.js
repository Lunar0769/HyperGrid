// canvas-confetti is fetched the first time somebody wins.
const load = () => import('canvas-confetti').then((m) => m.default)

// Victory confetti effect
export const fireVictoryConfetti = async () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const confetti = await load()
  const duration = 3000
  const animationEnd = Date.now() + duration
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 }

  const randomInRange = (min, max) => Math.random() * (max - min) + min

  const interval = setInterval(() => {
    const timeLeft = animationEnd - Date.now()

    if (timeLeft <= 0) {
      return clearInterval(interval)
    }

    const particleCount = 50 * (timeLeft / duration)

    // Fire from left side
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      colors: ['#00ffff', '#0080ff', '#ff0080', '#00ff80']
    })

    // Fire from right side
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      colors: ['#00ffff', '#0080ff', '#ff0080', '#00ff80']
    })
  }, 250)
}
