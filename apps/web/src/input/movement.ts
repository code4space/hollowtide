import { useEffect } from 'react'

let holders = 0
export const movementIsOff = () => holders > 0

// For screens that read the arrows themselves
export function useOwnArrows(active = true) {
  useEffect(() => {
    if (!active) return
    holders++
    return () => {
      holders--
    }
  }, [active])
}
