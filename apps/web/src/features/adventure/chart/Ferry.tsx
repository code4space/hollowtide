import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { animate } from '../../../lib/motion'
import { Drawn } from '../Drawn'
import type { Point } from '../map/geometry'
import { lengthOf, walkFrames } from '../path'
import { voyage } from './layout'

const PACE = { perPixel: 7, least: 500, most: 1500 }
// Middle of the hull on the water
const HULL = { x: 17, y: 30 }

export function Ferry({ moorings, stop }: { moorings: readonly Point[]; stop: number }) {
  const boat = useRef<HTMLSpanElement>(null)
  const last = useRef(stop)
  const [heading, setHeading] = useState<'east' | 'west' | null>(null)
  const { x, y } = moorings[stop]!

  useLayoutEffect(() => {
    if (last.current === stop) return
    const path = voyage(moorings, last.current, stop)
    last.current = stop
    setHeading(path.at(-1)!.x < path[0]!.x ? 'west' : 'east')
    audio.play('wave', { delay: 0.1 })
    let live = true
    const duration = Math.min(PACE.most, Math.max(PACE.least, lengthOf(path) * PACE.perPixel))
    void animate(boat.current, walkFrames(path), { duration }).then(() => live && setHeading(null))
    return () => {
      live = false
    }
  }, [moorings, stop])

  // A new sheet size is not a voyage
  useEffect(() => () => boat.current?.getAnimations?.().forEach((animation) => animation.cancel()), [moorings])

  return (
    <span ref={boat} className="ferry" data-heading={heading} style={{ transform: `translate(calc(${x} * var(--u)), calc(${y} * var(--u)))` }}>
      <Drawn name="wake" x={-HULL.x - 14} y={-3} className="ferry-wake" />
      <Drawn name="ferry" x={-HULL.x} y={-HULL.y} className="ferry-hull" />
    </span>
  )
}
