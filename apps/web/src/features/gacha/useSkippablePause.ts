import { useRef } from 'react'
import { prefersReducedMotion } from '../../lib/motion'

// Pauses of one event, all cut short by a single tap
export function useSkippablePause() {
  const skipped = useRef(false)
  const wake = useRef<() => void>(undefined)
  return {
    reset: () => { skipped.current = prefersReducedMotion() },
    skip: () => {
      skipped.current = true
      wake.current?.()
    },
    pause: (ms: number) =>
      skipped.current || !ms
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, ms)
            wake.current = () => {
              clearTimeout(timer)
              resolve()
            }
          }),
    isSkipped: () => skipped.current,
  }
}
