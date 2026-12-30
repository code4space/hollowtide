import { audio } from '../../../audio/AudioManager'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { StirringMark } from '../evolution/StirringMark'
import { TALENTS } from '../talents'
import { activeFilters, CLEARED, type FilterChange, type FilterName, type RosterFilters } from '../useRosterParams'
import type { Offers } from '../useShelf'
import { wordFor } from './filterWords'

interface Props {
  filters: RosterFilters
  offers: Offers
  // Undefined while the first answer is on its way
  found?: number
  everyone?: number
  onChange: (change: FilterChange) => void
  // Keeps the questions of a team choice at hand
  quick?: boolean
}

const ICONS: Record<Exclude<FilterName, 'ready'>, (filters: RosterFilters) => string> = {
  search: () => uiIcon('magnifier'),
  talent: ({ talent }) => TALENTS[talent!].icon,
  element: ({ element }) => elementIcon(element!),
  role: ({ role }) => roleIcon(role!),
  tier: () => uiIcon('trophy'),
  fits: () => uiIcon('plus'),
  strong: () => uiIcon('target'),
  team: () => uiIcon('flag'),
}

function countOf(found: number, everyone: number | undefined, filtered: boolean) {
  if (filtered && everyone !== undefined) return `${found} of ${everyone}`
  return found === 1 ? '1 Familiar' : `${found} Familiars`
}

// How many are left, and why
export function Chips({ filters, offers, found, everyone, onChange, quick = false }: Props) {
  const active = activeFilters(filters)
  const switches = quick ? ([offers.fitting && 'fits', offers.fighting && 'strong', offers.teaming && 'team'] as const).filter((name) => name !== false) : []
  const turn = (change: FilterChange) => {
    audio.play('select')
    onChange(change)
  }
  return (
    <div className="roost-chips">
      <p className="pill roost-chips-count" role="status" data-testid="roster-count">{found !== undefined && countOf(found, everyone, active.length > 0)}</p>
      {switches.map((name) => (
        <button key={name} type="button" className="roost-chip roost-chip-switch" aria-pressed={filters[name]} onClick={() => turn({ [name]: filters[name] ? '' : '1' })} data-testid={`quick-${name}`}>
          <Icon src={ICONS[name](filters)} />
          <span>{wordFor(name, filters)}</span>
        </button>
      ))}
      {active.filter((name) => !(switches as FilterName[]).includes(name)).map((name) => (
        <button key={name} type="button" className="roost-chip" aria-label={`Remove the filter ${wordFor(name, filters)}`} onClick={() => turn({ [name]: '' })} data-testid={`chip-${name}`}>
          {name === 'ready' ? <StirringMark state="ready" /> : <Icon src={ICONS[name](filters)} />}
          <span>{wordFor(name, filters)}</span>
          <Icon src={uiIcon('close')} size={16} />
        </button>
      ))}
      {active.length > 1 && <button type="button" className="roost-chip-clear" onClick={() => turn(CLEARED)} data-testid="roster-reset">Clear all</button>}
    </div>
  )
}
