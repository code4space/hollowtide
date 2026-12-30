import { useCallback, useRef, type RefObject } from 'react'
import { animate } from '../../../lib/motion'

// Never more than three in a second
const REST = 360
const STRONGEST = 0.42

export function useFlash(ref: RefObject<HTMLElement | null>) {
  const last = useRef(0)
  return useCallback((color: string, strength: number) => {
    const now = performance.now()
    if (!ref.current || now - last.current < REST) return
    last.current = now
    ref.current.style.background = color
    void animate(ref.current, [{ opacity: Math.min(STRONGEST, strength) }, { opacity: 0 }], { duration: 220, easing: 'steps(5)' })
  }, [ref])
}
