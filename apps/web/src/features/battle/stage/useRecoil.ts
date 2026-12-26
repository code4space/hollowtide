import { useLayoutEffect, useRef } from 'react'
import { animate, prefersReducedMotion } from '../../../lib/motion'
import type { Blow } from '../blow'
import { usePace } from '../pace'
import { massOf } from './mass'
import { recoilOf } from './recoil'

// A little wound without a blow, such as poison
const TWINGE: Pick<Blow, 'stop' | 'push' | 'squash'> = { stop: 0, push: 2, squash: 0.03 }

interface Body { sprite: string; scale: number; away: 1 | -1 }

// Thrown back again by every blow, as far as it weighs
export function useRecoil(hurtKey: string | undefined, blow: Blow | undefined, { sprite, scale, away }: Body) {
  const box = useRef<HTMLDivElement>(null)
  const pace = usePace()
  const latest = useRef({ blow, sprite, scale, away, pace })
  useLayoutEffect(() => {
    latest.current = { blow, sprite, scale, away, pace }
  })
  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    element.classList.remove('hit')
    if (!hurtKey) return
    // Restarts the flash
    void element.offsetWidth
    element.classList.add('hit')
    if (prefersReducedMotion()) return
    const { blow: by = TWINGE, sprite: form, ...rest } = latest.current
    const { keyframes, duration } = recoilOf(by, { ...rest, mass: massOf(form) })
    void animate(element, keyframes, { duration })
  }, [hurtKey])
  return box
}
