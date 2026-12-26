import { useEffect, useState } from 'react'
import { usePace } from '../../pace'
import type { Pose } from '../types'

// Which picture of a film is up, for whatever hangs on it
export function useStep({ steps, ms, once }: Pose, key: string, still: boolean): number {
  const pace = usePace()
  const last = once ? steps.length - 1 : 0
  const [now, setNow] = useState({ key, step: 0 })
  useEffect(() => {
    if (!last || still) return
    const timer = setInterval(() => setNow((before) => ({ key, step: Math.min(last, before.key === key ? before.step + 1 : 1) })), ms / pace)
    return () => clearInterval(timer)
  }, [key, last, ms, pace, still])
  return still ? last : now.key === key ? now.step : 0
}
