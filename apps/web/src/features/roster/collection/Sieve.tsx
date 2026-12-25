import { useId, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { ELEMENTS, ROLES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { StirringMark } from '../evolution/StirringMark'
import { activeFilters, CLEARED, type FilterChange, type RosterFilters } from '../useRosterParams'
import { SearchField } from './SearchField'
import { SortMenu } from './SortMenu'
import './sieve.css'

interface Props {
  filters: RosterFilters
  onChange: (change: FilterChange) => void
  // Offers "Can evolve"
  evolving?: boolean
}

const named = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

export function Sieve({ filters, onChange, evolving = false }: Props) {
  const [open, setOpen] = useState(false)
  const drawer = useId()
  const hidden = activeFilters({ ...filters, search: undefined })

  const set = (change: FilterChange) => {
    audio.play('select')
    onChange(change)
  }

  return (
    <form className="pixel night roost-sieve" role="search" aria-label="Filter your Familiars" onSubmit={(event) => event.preventDefault()}>
      <SearchField value={filters.search ?? ''} onChange={(search) => onChange({ search })} />
      <Button tone="dark" className="roost-sieve-toggle" icon={uiIcon('filter')} aria-expanded={open} aria-controls={drawer} onClick={() => setOpen(!open)} data-testid="roster-filter">
        <span className="roost-sieve-word">Filter</span>
        {hidden > 0 && <span className="badge-count">{hidden}<span className="sr-only"> active</span></span>}
      </Button>
      <div className="roost-sieve-drawer" id={drawer} data-open={open}>
        <div className="roost-sieve-row" role="group" aria-label="Element" data-testid="roster-element">
          {ELEMENTS.map((element) => (
            <button key={element} type="button" className="roost-sieve-pick" aria-pressed={filters.element === element} aria-label={named(element)} title={named(element)} onClick={() => set({ element: filters.element === element ? '' : element })} data-testid={`roster-element-${element}`}>
              <Icon src={elementIcon(element)} />
            </button>
          ))}
        </div>
        <div className="roost-sieve-row" role="group" aria-label="Role" data-testid="roster-role">
          {ROLES.map((role) => (
            <button key={role} type="button" className="roost-sieve-pick" aria-pressed={filters.role === role} aria-label={role} title={role} onClick={() => set({ role: filters.role === role ? '' : role })} data-testid={`roster-role-${role}`}>
              <Icon src={roleIcon(role)} />
            </button>
          ))}
        </div>
        {evolving && (
          <button type="button" className="roost-sieve-ready" aria-pressed={filters.ready} onClick={() => set({ ready: filters.ready ? '' : '1' })} data-testid="roster-ready">
            <StirringMark state="ready" />
            Can evolve
          </button>
        )}
        {activeFilters(filters) > 0 && (
          <button type="button" className="roost-sieve-clear" onClick={() => set(CLEARED)} data-testid="roster-reset">Clear</button>
        )}
      </div>
      <SortMenu value={filters.sort} onChange={(sort) => onChange({ sort })} />
    </form>
  )
}
