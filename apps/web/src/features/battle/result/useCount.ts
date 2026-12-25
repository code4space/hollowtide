import { useEffect, useState } from 'react'

const STEPS = 12
const LENGTH = 480

// Starts once the coins have landed
export function useCount(from: number, to: number, delay: number, still: boolean) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (still || step >= STEPS) return
    const timer = setTimeout(() => setStep(step + 1), step === 0 ? delay : LENGTH / STEPS)
    return () => clearTimeout(timer)
  }, [step, delay, still])

  return still ? to : Math.round(from + ((to - from) * step) / STEPS)
}
