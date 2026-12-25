import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useBack } from '../../input'
import { Button } from '../../ui/Button'
import { EmptyState, QueryState } from '../../ui/states'
import { Chips } from './collection/Chips'
import { titled } from './collection/filterWords'
import { Pager } from './collection/Pager'
import { ShelfSkeleton } from './collection/ShelfSkeleton'
import { Sieve } from './collection/Sieve'
import { CompareSheet } from './compare/CompareSheet'
import { PickTile } from './PickTile'
import { useOrder } from './useOrder'
import { useRosterList } from './useRosterList'
import { activeFilters, CLEARED, useRosterParams, type FilterChange, type RosterFilters } from './useRosterParams'
import './shelf.css'

interface Props {
  renderTile: (creature: CreatureView, index: number) => ReactNode
  // Offers the "Can evolve" filter
  evolving?: boolean
  // Offers the "In team" filter
  team?: readonly string[]
}

function Nobody({ filters, onClear }: { filters: RosterFilters; onClear: () => void }) {
  if (activeFilters(filters).length === 0) {
    return (
      <EmptyState title="Room for a first friend" picture="nest">
        <p><Link to="/encounter">Go looking</Link> for your first Familiar.</p>
      </EmptyState>
    )
  }
  const { ready, element, role, search } = filters
  const kind = [element && titled(element), role].filter(Boolean).join(' ')
  const advice = ready ? 'Open a Familiar and look at its paths to see what it still needs.'
    : search ? 'Only names are searched. A few letters are enough.'
      : `None of yours is ${kind || 'like that'} yet. The grove may help.`
  return (
    <EmptyState title={ready ? 'Nobody is ready yet' : 'No one answers to that'} picture="lamp">
      <p>{advice}</p>
      <Button onClick={onClear} data-testid="roster-clear">Show everyone</Button>
    </EmptyState>
  )
}

export function RosterBrowser({ renderTile, evolving = false, team }: Props) {
  const top = useRef<HTMLElement>(null)
  const { filters, update } = useRosterParams()
  const { order, choose } = useOrder()
  const everyone = useGetPlayerQuery().data?.creatureCount
  const wanted = { ...filters, ready: evolving && filters.ready, team: team !== undefined && filters.team }
  const roster = useRosterList(wanted, order, team)
  // Null while nobody compares
  const [compared, setCompared] = useState<string[] | null>(null)
  const asked = JSON.stringify([wanted, order])
  const lastAsked = useRef(asked)

  // Other Familiars are read from the first shelf on
  useEffect(() => {
    if (lastAsked.current !== asked && (top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView?.({ block: 'start' })
    lastAsked.current = asked
  }, [asked])
  useBack(compared && compared.length < 2 ? () => setCompared(null) : null)

  const change = (to: FilterChange) => update(to)
  function weigh(id: string) {
    audio.play('select')
    setCompared((ids) => (ids?.includes(id) ? ids.filter((other) => other !== id) : [...(ids ?? []), id]))
  }
  const compareTile = (creature: CreatureView) => (
    <PickTile creature={creature} place={team && team.includes(creature.id) ? team.indexOf(creature.id) + 1 : null} pressed={compared?.includes(creature.id) ?? false} onPick={() => weigh(creature.id)} testId="compare-tile" />
  )

  return (
    <section ref={top} className="roost-browser" aria-label="Your Familiars" data-comparing={compared !== null}>
      <Sieve
        filters={wanted} onChange={change} evolving={evolving} teaming={team !== undefined}
        order={order} onOrder={choose} found={roster.data?.total}
        comparing={compared !== null} onCompare={() => setCompared(compared ? null : [])}
      />
      <Chips filters={wanted} found={roster.data?.total} everyone={everyone} onChange={change} />
      {compared && (
        <p className="roost-comparing" role="status">
          <span>{compared.length === 0 ? 'Choose two to put side by side.' : 'And who else?'}</span>
          <button type="button" className="roost-chip-clear" onClick={() => setCompared(null)} data-testid="compare-stop">Stop comparing</button>
        </p>
      )}
      <QueryState query={roster} skeleton={<ShelfSkeleton />}>
        {({ creatures, total, page: shown, pageCount }) => (
          <>
            {creatures.length > 0
              ? (
                  <ul className="tile-grid" aria-busy={roster.isFetching} data-testid="roster-grid">
                    {creatures.map((creature, index) => <li key={creature.id}>{compared ? compareTile(creature) : renderTile(creature, index)}</li>)}
                  </ul>
                )
              : <Nobody filters={wanted} onClear={() => change(CLEARED)} />}
            {creatures.length > 0 && <Pager page={shown} pageCount={pageCount} total={total} onTurn={(to) => update({ page: String(to) })} />}
          </>
        )}
      </QueryState>
      {compared && compared.length >= 2 && <CompareSheet first={compared} onClose={() => setCompared(null)} />}
    </section>
  )
}
