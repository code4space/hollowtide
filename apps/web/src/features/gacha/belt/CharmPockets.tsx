import type { Balances, Charm, EncounterView } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { KeyHint } from '../../../ui/KeyCap'

interface Props {
  guest: EncounterView
  balances: Balances
  // Already in the air, not yet on the bill
  thrown: Charm | null
  // The keyboard returns to the charm it used
  last: Charm | null
  onOffer: (charm: Charm) => void
}

export function CharmPockets({ guest, balances, thrown, last, onOffer }: Props) {
  const first = last && balances[last] > 0 ? last : CHARMS.find((charm) => balances[charm] > 0)
  return (
    <ul className="charm-belt" data-guide={first ? 'charm' : undefined} aria-label={`Offer ${guest.species.name} a charm`}>
      {CHARMS.map((charm, i) => {
        const left = balances[charm] - (thrown === charm ? 1 : 0)
        const chance = formatChance(guest.chances[charm])
        return (
          <li key={charm}>
            <button
              type="button"
              className="charm-pocket"
              disabled={balances[charm] < 1}
              onClick={() => onOffer(charm)}
              aria-label={`Offer a ${RESOURCE_NAMES[charm]}, ${chance} chance, ${left} left`}
              aria-keyshortcuts={String(i + 1)}
              data-focus-first={charm === first || undefined}
              data-testid={`throw-${charm}`}
            >
              <img src={resourceIcon(charm)} alt="" width={32} height={32} draggable={false} data-gone={thrown === charm || undefined} />
              <strong>{chance}</strong>
              <span className="charm-name">{RESOURCE_NAMES[charm].replace(' Charm', '')}</span>
              <span className="charm-count">x{left}</span>
              <KeyHint name={String(i + 1)} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
