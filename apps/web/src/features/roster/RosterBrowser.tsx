import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetRosterQuery } from '../../api/endpoints'
import { Button } from '../../ui/Button'
import { EmptyState, QueryState } from '../../ui/states'
import { Pager } from './collection/Pager'
import { ShelfSkeleton } from './collection/ShelfSkeleton'
import { Sieve } from './collection/Sieve'
import { activeFilters, CLEARED, useRosterParams } from './useRosterParams'
import './shelf.css'

interface Props {
  renderTile: (creature: CreatureView, index: number) => ReactNode
  // Offers the "Can evolve" filter
  evolving?: boolean
}

export function RosterBrowser({ renderTile, evolving = false }: Props) {
  const { filters, update } = useRosterParams()
  const wanted = { ...filters, ready: evolving && filters.ready }
  const roster = useGetRosterQuery(wanted)

  return (
    <section className="roost-browser" aria-label="Your Familiars">
      <Sieve filters={wanted} onChange={update} evolving={evolving} />
      <QueryState query={roster} skeleton={<ShelfSkeleton />}>
        {({ creatures, total, page, pageCount }) => (
          <>
            {creatures.length > 0 && (
              <ul className="tile-grid" aria-busy={roster.isFetching} data-testid="roster-grid">
                {creatures.map((creature, index) => <li key={creature.id}>{renderTile(creature, index)}</li>)}
              </ul>
            )}
            {creatures.length === 0 && (activeFilters(wanted) > 0
              ? (
                  <EmptyState title={wanted.ready ? 'Nobody is ready yet' : 'No one answers to that'} picture="lamp">
                    <p>{wanted.ready ? 'Open a Familiar and look at its paths to see what it still needs.' : 'Try another name, role or element.'}</p>
                    <Button onClick={() => update(CLEARED)} data-testid="roster-clear">Show everyone</Button>
                  </EmptyState>
                )
              : (
                  <EmptyState title="Room for a first friend" picture="nest">
                    <p><Link to="/encounter">Go looking</Link> for your first Familiar.</p>
                  </EmptyState>
                ))}
            {creatures.length > 0 && <Pager page={page} pageCount={pageCount} total={total} onTurn={(to) => update({ page: String(to) })} />}
          </>
        )}
      </QueryState>
    </section>
  )
}
