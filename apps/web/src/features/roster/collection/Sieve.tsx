import { useState } from 'react'
import { uiIcon } from '../../../lib/art'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import type { Order } from '../sorts'
import { activeFilters, CLEARED } from '../useRosterParams'
import { Picks, type PicksProps } from './Picks'
import { SearchField } from './SearchField'
import { SortMenu } from './SortMenu'
import './sieve.css'

interface Props extends PicksProps {
  order: Order
  onOrder: (order: Order) => void
  found?: number
  comparing: boolean
  onCompare: () => void
  // Leaves room for others beside it
  compact?: boolean
}

// Without room for a row of picks they open as a sheet
const NARROW = '(max-width: 1099px)'

function PicksSheet({ found, onClose, ...picks }: PicksProps & { found?: number; onClose: () => void }) {
  return (
    <Modal title="Who are you looking for?" onClose={onClose} testId="filter-sheet">
      <div className="roost-picks-sheet">
        <Picks {...picks} whole />
        <div className="roost-picks-end">
          <Button disabled={activeFilters(picks.filters).length === 0} onClick={() => picks.onChange(CLEARED)} data-testid="filter-sheet-clear">Clear</Button>
          <Button weight="primary" onClick={onClose} data-testid="filter-sheet-done">{found === undefined ? 'Show' : `Show ${found}`}</Button>
        </div>
      </div>
    </Modal>
  )
}

// One strip of night glass, at the thumb on a phone
export function Sieve({ order, onOrder, found, comparing, onCompare, compact = false, ...picks }: Props) {
  const [open, setOpen] = useState(false)
  const narrow = useMediaQuery(NARROW) || compact
  const { filters, onChange } = picks
  const chosen = activeFilters({ ...filters, search: undefined }).length

  return (
    <form className="pixel night roost-sieve" role="search" aria-label="Find a Familiar" onSubmit={(event) => event.preventDefault()}>
      <SearchField value={filters.search ?? ''} onChange={(search) => onChange({ search })} />
      {!narrow && <Picks {...picks} />}
      <Button tone="dark" className="roost-sieve-square" icon={uiIcon('filter')} aria-label={chosen ? `Filter, ${chosen} active` : 'Filter'} aria-haspopup="dialog" onClick={() => setOpen(true)} data-testid="roster-filter">
        <span className="roost-sieve-word">{narrow ? 'Filter' : 'More'}</span>
        {narrow && chosen > 0 && <span className="badge-count" aria-hidden>{chosen}</span>}
      </Button>
      <SortMenu order={order} onChoose={onOrder} />
      {!compact && <Button tone="dark" className="roost-sieve-compare" icon={uiIcon('coinflip')} aria-pressed={comparing} aria-label="Compare two Familiars" onClick={onCompare} data-testid="roster-compare">
        <span className="roost-sieve-word">Compare</span>
      </Button>}
      {open && <PicksSheet {...picks} found={found} onClose={() => setOpen(false)} />}
    </form>
  )
}
