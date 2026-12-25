import type { Balances, Charm, EncounterView } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../lib/game'
import { KeyHint } from '../../ui/KeyCap'

interface Props {
  // Null while nobody is there to offer one to
  encounter: EncounterView | null
  balances: Balances
  disabled: boolean
  onThrow: (charm: Charm) => void
}

const Pocket = ({ charm, chance, left }: { charm: Charm; chance: string; left: number }) => (
  <>
    <img src={resourceIcon(charm)} alt="" width={32} height={32} draggable={false} />
    <strong>{chance}</strong>
    <span className="charm-name">{RESOURCE_NAMES[charm].replace(' Charm', '')}</span>
    <span className="charm-count">x{left}</span>
  </>
)

export function CharmBelt({ encounter, balances, disabled, onThrow }: Props) {
  const first = CHARMS.find((charm) => balances[charm] > 0)
  return (
    <ul className="charm-belt" data-guide={encounter && !disabled ? 'charm' : undefined} aria-label={encounter ? 'Offer a charm' : 'Your charms'}>
      {CHARMS.map((charm, i) => {
        const left = balances[charm]
        if (!encounter) return <li key={charm} className="charm-pocket"><Pocket charm={charm} chance="?" left={left} /></li>
        const chance = formatChance(encounter.chances[charm])
        return (
          <li key={charm}>
            <button
              type="button"
              className="charm-pocket"
              disabled={disabled || left < 1}
              onClick={() => onThrow(charm)}
              aria-label={`Offer a ${RESOURCE_NAMES[charm]}, ${chance} chance, ${left} left`}
              aria-keyshortcuts={String(i + 1)}
              data-focus-first={charm === first || undefined}
              data-testid={`throw-${charm}`}
            >
              <Pocket charm={charm} chance={chance} left={left} />
              <KeyHint name={String(i + 1)} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
