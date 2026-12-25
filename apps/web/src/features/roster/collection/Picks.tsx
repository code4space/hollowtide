import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { audio } from '../../../audio/AudioManager'
import { ELEMENTS, ROLES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { StirringMark } from '../evolution/StirringMark'
import type { FilterChange, RosterFilters } from '../useRosterParams'
import { titled } from './filterWords'

export interface PicksProps {
  filters: RosterFilters
  onChange: (change: FilterChange) => void
  // Offers "Can evolve"
  evolving: boolean
  // Offers "In team"
  teaming: boolean
}

// Every filter except the name, in a row or in a sheet
export function Picks({ filters, onChange, evolving, teaming }: PicksProps) {
  const set = (change: FilterChange) => {
    audio.play('select')
    onChange(change)
  }
  return (
    <div className="roost-picks">
      <div className="roost-picks-row" role="group" aria-label="Role" data-testid="roster-role">
        {ROLES.map((role) => (
          <button key={role} type="button" className="roost-pick" aria-pressed={filters.role === role} aria-label={role} title={role} onClick={() => set({ role: filters.role === role ? '' : role })} data-testid={`roster-role-${role}`}>
            <Icon src={roleIcon(role)} />
            <span className="roost-pick-word">{role}</span>
          </button>
        ))}
      </div>
      <div className="roost-picks-row" role="group" aria-label="Element" data-testid="roster-element">
        {ELEMENTS.map((element) => (
          <button key={element} type="button" className="roost-pick" aria-pressed={filters.element === element} aria-label={titled(element)} title={titled(element)} onClick={() => set({ element: filters.element === element ? '' : element })} data-testid={`roster-element-${element}`}>
            <Icon src={elementIcon(element)} />
            <span className="roost-pick-word">{titled(element)}</span>
          </button>
        ))}
      </div>
      {(evolving || teaming) && (
        <div className="roost-picks-row" role="group" aria-label="Only show">
          {evolving && (
            <button type="button" className="roost-pick roost-pick-wide" aria-pressed={filters.ready} onClick={() => set({ ready: filters.ready ? '' : '1' })} data-testid="roster-ready">
              <StirringMark state="ready" />
              Can evolve
            </button>
          )}
          {teaming && (
            <button type="button" className="roost-pick roost-pick-wide" aria-pressed={filters.team} onClick={() => set({ team: filters.team ? '' : '1' })} data-testid="roster-team">
              <Icon src={uiIcon('flag')} />
              In team
            </button>
          )}
        </div>
      )}
    </div>
  )
}
