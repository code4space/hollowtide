import type { CSSProperties } from 'react'
import './sparks.css'

const COUNT = 14

// Chips of brass that fly from a blow
export const Sparks = ({ count = COUNT }: { count?: number }) => (
  <span className="roost-sparks" aria-hidden>
    {Array.from({ length: count }, (_, index) => (
      <i key={index} style={{ '--turn': `${(index / count) * 360 + (index % 3) * 9}deg`, '--far': 0.55 + ((index * 7) % 5) * 0.14 } as CSSProperties} />
    ))}
  </span>
)
