import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import { grown, merged, outline, type Box } from './boxes'

interface Props {
  // Asked every frame, for whatever moves
  find: () => HTMLElement[]
  // Left alone, but without a ring
  spare?: () => HTMLElement[]
  scene: string
  soft?: boolean
  onMove?: (lights: Box[]) => void
}

const pixel = () => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2

function bringIntoView(boxes: Box[], floor: number) {
  const top = Math.min(...boxes.map((box) => box.top))
  const bottom = Math.max(...boxes.map((box) => box.bottom))
  if (boxes.length === 0 || (top >= 0 && bottom <= floor)) return
  window.scrollBy({ top: (top + bottom - floor) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

const boxesOf = (elements: HTMLElement[]) => elements.map((element) => element.getBoundingClientRect())
const pathOf = (boxes: Box[], cut: number) => boxes.map((box) => outline(box, cut)).join('')

// Darkens everything but what is meant
export function Spotlight({ find, spare, scene, soft, onMove }: Props) {
  const veil = useRef<SVGPathElement>(null)
  const ring = useRef<SVGPathElement>(null)
  const root = useRef<SVGSVGElement>(null)
  const drawn = useRef('')
  const meant = useRef<HTMLElement[]>([])

  const draw = useEffectEvent(() => {
    const found = find()
    const boxes = boxesOf(found)
    const calm = boxesOf(spare?.() ?? [])
    const { innerWidth: width, innerHeight: height } = window
    // Only a new light pulls the page along
    if (found.length !== meant.current.length || found.some((element, index) => element !== meant.current[index])) {
      meant.current = found
      bringIntoView(boxes, Math.min(height, ...calm.map(({ top }) => top).filter((top) => top > height / 2)))
    }
    const key = [scene, width, height, ...[...boxes, ...calm].flatMap(({ x, y, right, bottom }) => [x, y, right, bottom].map(Math.round))].join()
    if (key === drawn.current) return
    drawn.current = key
    const u = pixel()
    const lights = merged(boxes.map((box) => grown(box, 2 * u)))
    root.current?.setAttribute('data-on', String(lights.length > 0))
    veil.current?.setAttribute('d', `M0 0H${width}V${height}H0Z${pathOf([...lights, ...calm], u)}`)
    ring.current?.setAttribute('d', pathOf(lights, u))
    onMove?.(lights)
  })

  // Before the first picture, so nothing jumps
  useLayoutEffect(() => draw(), [])
  useEffect(() => {
    let frame = 0
    const follow = () => {
      draw()
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <svg ref={root} className="drill-veil" data-soft={soft} aria-hidden data-testid="drill-light">
      <path ref={veil} className="drill-dark" fillRule="evenodd" />
      <path key={scene} ref={ring} className="drill-ring" />
    </svg>
  )
}
