import { useEffect, useState } from 'react'
import { hourNow } from '../hub/scene/light'
import { wishes } from '../hub/scene/useStage'

const MORNING = 7.7
const CLOCK = 180_000

// The first morning is a morning, whatever the clock says
export function useHour(first: boolean) {
  const [now, setNow] = useState(hourNow)
  // It stays morning until you leave
  const [morning] = useState(first)
  useEffect(() => {
    const clock = setInterval(() => !document.hidden && setNow(hourNow()), CLOCK)
    return () => clearInterval(clock)
  }, [])
  return wishes().hour ?? (morning ? MORNING : now)
}
