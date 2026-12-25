import { useEffect, useRef } from 'react'

// Quick turns add up before the page follows
export function useAhead<T>(open: T) {
  const aheadRef = useRef(open)
  useEffect(() => { aheadRef.current = open }, [open])
  return aheadRef
}
