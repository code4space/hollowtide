import type { CSSProperties } from 'react'
import type { EncounterView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import type { Spot } from '../../stage/canvas'
import type { Seats } from './seating'

interface Props { guests: readonly EncounterView[]; seats: Seats; spots: readonly Spot[]; inert: boolean; onChoose: (id: string) => void }

// Those who wait can be asked to come forward
export function Others({ guests, seats, spots, inert, onChoose }: Props) {
  return (
    <ul className="others" inert={inert} aria-label="Others who wait">
      {guests.map(({ id, species: { name, tier } }) => {
        const [x, y] = spots[seats.get(id) ?? 0] ?? [0, 0]
        if (!seats.get(id)) return null
        return (
          <li key={id} style={{ '--x': x, '--y': y } as CSSProperties}>
            <button type="button" onClick={() => { audio.play('click'); onChoose(id) }} aria-label={`Talk to ${name}, tier ${tier}`} data-testid={`guest-${id}`}>
              <span className="others-name" data-tier={tier}>{name}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
