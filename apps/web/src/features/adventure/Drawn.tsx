import type { CSSProperties } from 'react'
import { at, drawnFile, sizeOf, type DrawnName } from './art'
import './drawn.css'

interface Props {
  name: DrawnName
  // Left upper corner in drawn pixels
  x?: number
  y?: number
  frames?: number
  className?: string
  style?: CSSProperties
}

// One picture of public/chart on the pixel grid
export function Drawn({ name, x, y, frames = 1, className = '', style }: Props) {
  const [width, height] = sizeOf(name)
  const spot = x === undefined || y === undefined ? undefined : at(x, y)
  return (
    <span
      aria-hidden
      className={`drawn ${className}`}
      data-placed={spot !== undefined}
      style={{ ...spot, '--w': width / frames, '--h': height, '--frames': frames, backgroundImage: `url(${drawnFile(name)})`, ...style } as CSSProperties}
    />
  )
}
