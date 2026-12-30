import { startTransition, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useBack } from '../../input'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { Button } from '../../ui/Button'
import { EmptyState, QueryState } from '../../ui/states'
import { Chips } from './collection/Chips'
import { titled } from './collection/filterWords'
import { Pager } from './collection/Pager'
import { ShelfSkeleton } from './collection/ShelfSkeleton'
import { Sieve } from './collection/Sieve'
import { CompareSheet } from './compare/CompareSheet'
import { PickTile } from './PickTile'
import { TALENTS } from './talents'
import type { Shelf } from './useShelf'
import { activeFilters, CLEARED, type RosterFilters } from './useRosterParams'
import './shelf.css'

export interface ShelvesProps {
  shelf: Shelf
  renderTile: (creature: CreatureView, index: number) => ReactNode
  team?: readonly string[]
  // Beside a dossier: small portraits, and comparing happens there
  compact?: boolean
}

function adviceFor({ ready, fits, strong, search, talent, element, role }: RosterFilters) {
  if (ready) return 'Open a Familiar and look at its paths to see what it still needs.'
  if (fits) return 'Nobody makes this team better than it is now. That is good news.'
  if (strong) return 'Nobody of yours hits these foes on a weak spot. The grove may help.'
  if (search) return 'Try the first letters of a name, or what somebody does: "heals", "burn", "breaks guard", "weather".'
  if (talent) return `None of yours can do that yet: ${TALENTS[talent].name.toLowerCase()}. The grove may help.`
  return `None of yours is ${[element && titled(element), role].filter(Boolean).join(' ') || 'like that'} yet. The grove may help.`
}

function Nobody({ filters, onClear }: { filters: RosterFilters; onClear: () => void }) {
  const active = activeFilters(filters)
  if (active.length === 0) {
    return (
      <EmptyState title="Room for a first friend" picture="nest">
        <p><Link to="/encounter">Go looking</Link> for your first Familiar.</p>
      </EmptyState>
    )
  }
  return (
    <EmptyState title={filters.ready ? 'Nobody is ready yet' : 'No one answers to that'} picture="lamp">
      <p>{active.length > 1 ? 'Nobody is all of that at once. Take one filter away.' : adviceFor(filters)}</p>
      <Button onClick={onClear} data-testid="roster-clear">Show everyone</Button>
    </EmptyState>
  )
}

// Whoever stands below the first look comes a moment later
function Place({ atOnce, children }: { atOnce: boolean; children: ReactNode }) {
  const [here, setHere] = useState(atOnce)
  useEffect(() => startTransition(() => setHere(true)), [])
  return <li>{here && children}</li>
}

export function Shelves({ shelf: { offers, wanted, order, choose, update, roster }, renderTile, team, compact = false }: ShelvesProps) {
  const top = useRef<HTMLElement>(null)
  const firstLook = useMediaQuery('(max-width: 767px)') ? 9 : 24
  const everyone = useGetPlayerQuery().data?.creatureCount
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

  function weigh(id: string) {
    audio.play('select')
    setCompared((ids) => (ids?.includes(id) ? ids.filter((other) => other !== id) : [...(ids ?? []), id]))
  }
  const compareTile = (creature: CreatureView) => (
    <PickTile creature={creature} place={team && team.includes(creature.id) ? team.indexOf(creature.id) + 1 : null} pressed={compared?.includes(creature.id) ?? false} onPick={() => weigh(creature.id)} testId="compare-tile" />
  )

  return (
    <section ref={top} className="roost-browser" aria-label="Your Familiars" data-comparing={compared !== null} data-compact={compact}>
      <Sieve
        filters={wanted} offers={offers} onChange={update} order={order} onOrder={choose} found={roster.data?.total} compact={compact}
        comparing={compared !== null} onCompare={() => setCompared(compared ? null : [])}
      />
      <Chips filters={wanted} offers={offers} found={roster.data?.total} everyone={everyone} onChange={update} quick={compact} />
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
                    {creatures.map((creature, index) => <Place key={creature.id} atOnce={index < firstLook}>{compared ? compareTile(creature) : renderTile(creature, index)}</Place>)}
                  </ul>
                )
              : <Nobody filters={wanted} onClear={() => update(CLEARED)} />}
            {creatures.length > 0 && <Pager page={shown} pageCount={pageCount} total={total} onTurn={(to) => update({ page: String(to) })} />}
          </>
        )}
      </QueryState>
      {compared && compared.length >= 2 && <CompareSheet first={compared} onClose={() => setCompared(null)} />}
    </section>
  )
}
