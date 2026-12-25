import { useEffect, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import { centreOn, type Span } from './camera'
import type { Point } from './geometry'

const pixels = (style: CSSStyleDeclaration, name: string) => parseFloat(style.getPropertyValue(name)) || 0

// Pans the frame, never the page
export function useCamera(frame: RefObject<HTMLElement | null>, world: RefObject<HTMLElement | null>, { x, y }: Point, span: { x: Span; y: Span }) {
  useEffect(() => {
    const box = frame.current
    const land = world.current
    if (!box?.scrollTo || !land) return
    let first = true
    const look = () => {
      const style = getComputedStyle(land)
      const u = pixels(style, '--u') || 2
      const [side, top, foot] = ['--cover-side', '--cover-top', '--cover-foot'].map((name) => pixels(style, name)) as [number, number, number]
      const [width, height] = [box.clientWidth - side, box.clientHeight - top - foot]
      box.scrollTo({
        left: land.offsetLeft + centreOn(x, span.x, width / u) * u - width / 2,
        top: land.offsetTop + centreOn(y, span.y, height / u) * u - top - height / 2,
        behavior: first || prefersReducedMotion() ? 'auto' : 'smooth',
      })
      first = false
    }
    look()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(look)
    observer.observe(box)
    return () => observer.disconnect()
  }, [frame, world, x, y, span])
}
