import { useEffect, useRef } from 'react'
import { focused } from './reach'

// Takes the focus when the control that led here is gone
export function useArrival<T extends HTMLElement>(among?: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (focused()) return
    const place = among ? ref.current?.querySelector<HTMLElement>(among) : ref.current
    place?.focus({ preventScroll: true })
    // Only when it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return ref
}
