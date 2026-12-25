import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { SegmentedControl } from '../../../ui/SegmentedControl'
import { CHAPTERS, chapterIcon } from '../chapters'
import { ROLES, STATES, type Filters, type RoleFilter, type StateFilter } from '../filters'

const STATE_NAMES: Record<StateFilter, string> = { all: 'All', unmet: 'Unmet', met: 'Met', befriended: 'Friends', kindred: 'Kindred' }
const ROLE_NAMES: Record<RoleFilter, string> = { all: 'Any', Tanker: 'Tanker', Combat: 'Combat', Support: 'Support' }

export function Finder({ filters, onChange }: { filters: Filters; onChange: (part: Partial<Filters>) => void }) {
  return (
    <form className="finder" role="search" aria-label="Look up a driftkin" onSubmit={(event) => event.preventDefault()}>
      <header>
        <h2>Index</h2>
        <p>Everyone in this book, in the order they were written down.</p>
      </header>
      <label className="field finder-name">
        <span className="type-label">Name</span>
        <span className="finder-field">
          <Icon src={uiIcon('magnifier')} />
          <input type="search" value={filters.find} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Brinepup, perhaps" onChange={(event) => onChange({ find: event.target.value })} data-testid="almanac-find" />
        </span>
      </label>
      <SegmentedControl label="How well you know them" value={filters.state} onChange={(state) => onChange({ state })} options={STATES.map((value) => ({ value, label: STATE_NAMES[value], testId: `almanac-state-${value}` }))} />
      <SegmentedControl label="Role" value={filters.role} onChange={(role) => onChange({ role })} options={ROLES.map((value) => ({ value, label: ROLE_NAMES[value], testId: `almanac-role-${value}` }))} />
      <fieldset className="finder-chapters">
        <legend>Chapter</legend>
        {CHAPTERS.map(({ id, name }) => (
          <button key={id} type="button" className="finder-chapter" data-element={id} aria-pressed={filters.chapter === id} onClick={() => onChange({ chapter: filters.chapter === id ? 'all' : id })} data-testid={`almanac-in-${id}`}>
            <Icon src={chapterIcon(id)} />
            <span>{name}</span>
          </button>
        ))}
      </fieldset>
    </form>
  )
}
