import type { CSSProperties } from 'react'
import type { BoonView } from '@hollowtide/contracts'
import { useShortcuts } from '../../input'
import { spireArt } from '../../lib/art'
import { KeyHint } from '../../ui/KeyCap'
import { lanternOf, tintOf } from './look'
import './boons.css'

interface OffersProps {
  offers: BoonView[]
  picksLeft: number
  busy: boolean
  onChoose: (boon: BoonView) => void
}

export function Offers({ offers, picksLeft, busy, onChoose }: OffersProps) {
  useShortcuts(
    Object.fromEntries(offers.map((boon, i) => [String(i + 1), { label: `Take ${boon.name}`, run: () => onChoose(boon) }])),
    { active: !busy },
  )
  return (
    <section className="offers" aria-label="Choose a boon" data-testid="offers">
      <h2>{picksLeft > 1 ? `Take a lantern, ${picksLeft} to pick` : 'Take one lantern along'}</h2>
      <ul>
        {offers.map((boon, i) => (
          <li key={boon.id} style={{ '--i': i } as CSSProperties}>
            <button
              type="button" className="offer" data-tint={tintOf(boon.id)} disabled={busy} onClick={() => onChoose(boon)}
              aria-keyshortcuts={String(i + 1)} data-focus-first={i === 0 || undefined} data-testid={`boon-${boon.id}`}
            >
              <img src={spireArt(lanternOf(boon.id))} alt="" />
              <span className="offer-tag">
                <strong>{boon.name}</strong>
                <span>{boon.description}</span>
                {boon.count > 0 && <em>Held: {boon.count}</em>}
              </span>
              <KeyHint name={String(i + 1)} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function HeldBoons({ boons }: { boons: BoonView[] }) {
  return (
    <section className="held" aria-label="Boons held">
      <h2>Lanterns carried</h2>
      {boons.length ? (
        <ul>
          {boons.map(({ id, name, description, count }) => (
            <li key={id}>
              <img src={spireArt(`light-${tintOf(id)}`)} alt="" />
              <span><strong>{name}{count > 1 && ` x${count}`}</strong> {description}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>None yet. Every floor you win offers one.</p>
      )}
    </section>
  )
}
