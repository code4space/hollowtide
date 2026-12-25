import { audio } from '../../../audio/AudioManager'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { StirringMark } from '../evolution/StirringMark'
import { activeFilters, CLEARED, type FilterChange, type FilterName, type RosterFilters } from '../useRosterParams'
import { wordFor } from './filterWords'

interface Props {
  filters: RosterFilters
  // Undefined while the first answer is on its way
  found?: number
  everyone?: number
  onChange: (change: FilterChange) => void
}

const ICONS: Record<Exclude<FilterName, 'ready'>, (filters: RosterFilters) => string> = {
  search: () => uiIcon('magnifier'),
  element: ({ element }) => elementIcon(element!),
  role: ({ role }) => roleIcon(role!),
  team: () => uiIcon('flag'),
}

function countOf(found: number, everyone: number | undefined, filtered: boolean) {
  if (filtered && everyone !== undefined) return `${found} of ${everyone}`
  return found === 1 ? '1 Familiar' : `${found} Familiars`
}

// How many are left, and why
export function Chips({ filters, found, everyone, onChange }: Props) {
  const active = activeFilters(filters)
  const drop = (change: FilterChange) => {
    audio.play('select')
    onChange(change)
  }
  return (
    <div className="roost-chips">
      <p className="pill roost-chips-count" role="status" data-testid="roster-count">{found !== undefined && countOf(found, everyone, active.length > 0)}</p>
      {active.map((name) => (
        <button key={name} type="button" className="roost-chip" aria-label={`Remove the filter ${wordFor(name, filters)}`} onClick={() => drop({ [name]: '' })} data-testid={`chip-${name}`}>
          {name === 'ready' ? <StirringMark state="ready" /> : <Icon src={ICONS[name](filters)} />}
          <span>{wordFor(name, filters)}</span>
          <Icon src={uiIcon('close')} size={16} />
        </button>
      ))}
      {active.length > 1 && <button type="button" className="roost-chip-clear" onClick={() => drop(CLEARED)} data-testid="roster-reset">Clear all</button>}
    </div>
  )
}
