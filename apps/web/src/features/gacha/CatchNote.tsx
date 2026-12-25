import { Link } from 'react-router-dom'
import type { SpeciesView, ThrowResult } from '@hollowtide/contracts'
import { portraitOf, resourceIcon, statIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'

// stable ref, scrolls only when hidden
function revealIfHidden(note: HTMLElement | null) {
  if (!note) return
  const { top, bottom } = note.getBoundingClientRect()
  if (top >= 0 && bottom <= window.innerHeight) return
  note.focus({ preventScroll: true })
  note.scrollIntoView?.({ block: 'nearest' })
}

function Duplicate({ duplicate }: { duplicate: NonNullable<ThrowResult['duplicate']> }) {
  const { starGained, shards } = duplicate
  return (
    <p className="catch-duplicate" data-testid="duplicate-result">
      <Icon src={starGained ? statIcon('star') : resourceIcon('shard')} />
      <span>
        {starGained ? 'You know this one already. Your partner gained a star.' : `Already in your crew: ${shards} shards instead.`}
        {starGained && shards > 0 && ` Plus ${shards} shards.`}
      </span>
    </p>
  )
}

export function CatchNote({ species: { name, sprite, tier }, result }: { species: SpeciesView; result: ThrowResult }) {
  return (
    <div ref={revealIfHidden} tabIndex={-1} className="pixel catch-note rise" data-tier={tier} role="status" data-testid="throw-result">
      <img src={portraitOf(sprite)} alt="" width={96} height={96} draggable={false} />
      <div className="catch-words">
        <h2>CONGRATS</h2>
        <p>You caught {name}!</p>
        {result.duplicate && <Duplicate duplicate={result.duplicate} />}
        {result.creature && <Link to={`/collection/${result.creature.id}`}>View in collection</Link>}
      </div>
    </div>
  )
}
