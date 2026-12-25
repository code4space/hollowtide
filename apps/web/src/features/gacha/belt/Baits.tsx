import type { CSSProperties } from 'react'
import type { Balances, Charm, EncounterView, OddsResponse } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { KeyHint } from '../../../ui/KeyCap'

interface Props {
  guest: EncounterView
  balances: Balances
  advice: Charm | null
  // On its way, not yet on the bill
  laid: Charm | null
  // The keyboard returns to the bait it used
  last: Charm | null
  rules: OddsResponse['charms'] | undefined
  onChoose: (charm: Charm) => void
}

// Every bait with its whole range, from every ring missed to every ring perfect
export function Baits({ guest, balances, advice, laid, last, rules, onChoose }: Props) {
  const first = last && balances[last] > 0 ? last : advice ?? CHARMS.find((charm) => balances[charm] > 0)
  return (
    <ul className="baits" data-guide={first ? 'charm' : undefined} aria-label={`Choose a bait for ${guest.species.name}`}>
      {CHARMS.map((charm, i) => {
        const { least, best } = guest.chances[charm]
        const left = balances[charm] - (laid === charm ? 1 : 0)
        const sure = least === best
        return (
          <li key={charm}>
            <button
              type="button" className="bait" disabled={balances[charm] < 1} onClick={() => onChoose(charm)} title={rules?.[charm].text}
              aria-label={`${RESOURCE_NAMES[charm]}, ${sure ? `${formatChance(best)} chance` : `chance from ${formatChance(least)} to ${formatChance(best)}`}, ${left} left.${rules ? ` ${rules[charm].text}.` : ''}${advice === charm ? ' Suits this guest.' : ''}`}
              aria-keyshortcuts={String(i + 1)} data-advised={advice === charm || undefined} data-focus-first={charm === first || undefined} data-testid={`bait-${charm}`}
              style={{ '--least': least / 100, '--best': best / 100 } as CSSProperties}
            >
              <img src={resourceIcon(charm)} alt="" width={32} height={32} draggable={false} data-gone={laid === charm || undefined} />
              <span className="bait-name">{RESOURCE_NAMES[charm].replace(' Charm', '')}</span>
              <span className="bait-least">{sure ? (best === 100 ? 'always' : 'a flat') : `${formatChance(least)} to`}</span>
              <strong>{formatChance(best)}</strong>
              <i className="bait-range" aria-hidden />
              <span className="bait-count">x{left}</span>
              {advice === charm && <span className="bait-advice">Suits it</span>}
              <KeyHint name={String(i + 1)} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
