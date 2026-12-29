import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '../../../../lib/motion'
import { between } from './gain'

const ROLL_MS = 640
const easeOut = (share: number) => 1 - (1 - share) ** 3

// A number that runs from what it was to what it is
export function Rolling({ from, to, delay = 0 }: { from: string; to: string; delay?: number }) {
  const [share, setShare] = useState(() => (prefersReducedMotion() ? 1 : 0))
  useEffect(() => {
    if (prefersReducedMotion()) return
    let request = 0
    const began = performance.now() + delay
    const tick = (now: number) => {
      const next = Math.min(1, Math.max(0, (now - began) / ROLL_MS))
      setShare(next)
      if (next < 1) request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [from, to, delay])
  return (
    <>
      <span aria-hidden data-rolling={share < 1 || undefined}>{between(from, to, easeOut(share))}</span>
      <span className="sr-only">{to}</span>
    </>
  )
}
