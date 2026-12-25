import type { EncounterView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { iconOf } from '../../../lib/art'

// On a phone those who wait look out of the belt
export function Rail({ guests, front, size, onChoose }: { guests: readonly EncounterView[]; front: string; size: number; onChoose: (id: string) => void }) {
  return (
    <ul className="guest-rail" aria-label="Who is here">
      {guests.map(({ id, species: { name, sprite, tier } }) => (
        <li key={id}>
          <button type="button" className="guest-seat" data-tier={tier} aria-pressed={id === front} aria-label={`${name}, tier ${tier}`} onClick={() => { audio.play('click'); onChoose(id) }} data-testid={`guest-${id}`}>
            <img src={iconOf(sprite)} alt="" width={48} height={48} draggable={false} />
          </button>
        </li>
      ))}
      {Array.from({ length: Math.max(0, size - guests.length) }, (_, i) => <li key={i} className="guest-seat" data-gone aria-hidden />)}
    </ul>
  )
}
