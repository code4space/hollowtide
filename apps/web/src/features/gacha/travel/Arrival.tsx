import { useBack } from '../../../input'
import type { PlaceView } from '@hollowtide/contracts'
import { Reader } from '../../adventure/story/Reader'

// Told once, with the place itself behind the words
export function Arrival({ place: { name, arrival }, onEnd }: { place: PlaceView; onEnd: () => void }) {
  useBack(onEnd)
  if (!arrival) return null
  return (
    <section className="arrival" aria-label={`You reach ${name}`} data-testid="arrival">
      <Reader lines={arrival} onEnd={{ label: 'Look around', run: onEnd }} />
    </section>
  )
}
