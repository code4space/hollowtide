import type { Frame } from '../frame'
import type { Places } from './layout'

// Adds up what many small blows did
export function Tally({ tally, places }: { tally: NonNullable<Frame['tally']>; places: Places }) {
  const place = places[tally.unit]
  if (!place) return null
  const { x, y, w, h } = place.body
  return (
    <p className="tally" style={{ left: Math.round(x + w / 2), top: Math.round(y + h * 0.92) }} aria-hidden>
      <strong key={tally.hits}>{tally.hits} hits</strong>
      <span>{tally.total}</span>
    </p>
  )
}
