import { useEffect, type RefObject } from 'react'
import { animate } from '../../../lib/motion'
import type { Frame } from '../frame'

export function useShake(ref: RefObject<HTMLElement | null>, frame?: Frame) {
  useEffect(() => {
    if (!frame?.shake) return
    const push = frame.shake === 'big' ? 9 : 4
    const keyframes = [0, -push, push * 0.7, -push * 0.4, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? -x / 2 : x / 3}px)` }))
    // after the hit stop
    void animate(ref.current, keyframes, { duration: 220, delay: frame.stop ?? 0, easing: 'steps(8)', composite: 'add' })
  }, [ref, frame])
}

const PUSH = { small: 4, big: 10 }
// Without a frame, for whoever stages an ultimate
export function shake(element: Element | null, power: 'small' | 'big') {
  const push = PUSH[power]
  const keyframes = [0, -push, push * 0.8, -push * 0.5, push * 0.25, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? -x / 2 : x / 3}px)` }))
  void animate(element, keyframes, { duration: power === 'big' ? 340 : 200, easing: 'steps(10)', composite: 'add' })
}
