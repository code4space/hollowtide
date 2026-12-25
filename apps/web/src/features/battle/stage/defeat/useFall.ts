import { useEffect, useState } from 'react'

export type Lying = 'down' | 'up' | 'still' | null

const GETS_UP = 0.55

// Follows one body: falls once, lies there, and may get up again
export function useFall(down: boolean): { lying: Lying; seconds: number } {
  const [{ lying, was }, setState] = useState<{ lying: Lying; was: boolean }>({ lying: down ? 'still' : null, was: down })
  if (was !== down) setState({ was: down, lying: down ? 'down' : 'up' })

  useEffect(() => {
    if (lying !== 'up') return
    const timer = setTimeout(() => setState((now) => ({ ...now, lying: now.lying === 'up' ? null : now.lying })), GETS_UP * 1000)
    return () => clearTimeout(timer)
  }, [lying])

  return { lying, seconds: GETS_UP }
}
