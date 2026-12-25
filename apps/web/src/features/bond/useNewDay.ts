import { useEffect, useRef } from 'react'

const LONGEST_TIMER = 2 ** 31 - 1

export function useNewDay(endsAt: string, onNewDay: () => void) {
  const run = useRef(onNewDay)
  useEffect(() => { run.current = onNewDay })
  useEffect(() => {
    const left = Date.parse(endsAt) - Date.now()
    // An old date must not ask forever
    if (!(left > 0)) return
    const timer = setTimeout(() => run.current(), Math.min(left + 1000, LONGEST_TIMER))
    return () => clearTimeout(timer)
  }, [endsAt])
}
