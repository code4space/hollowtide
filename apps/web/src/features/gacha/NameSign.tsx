import type { ReactNode } from 'react'
import type { EncounterView } from '@hollowtide/contracts'
import { roleIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { TypeBadge } from '../../ui/TypeBadge'

// Wood for the many, night glass for the few, brass for legends
const boardOf = (tier: number) => (tier >= 6 ? 'brass' : tier >= 4 ? 'pixel night' : 'timber')

interface Props {
  encounter: EncounterView
  // Its answer to the last charm
  children?: ReactNode
}

export function NameSign({ encounter, children }: Props) {
  const { species, failedThrows } = encounter
  return (
    <article className={`name-sign ${boardOf(species.tier)}`} data-rank={species.tier} data-testid="encounter-card">
      <p className="name-tier" data-tier={species.tier}>
        <span>Tier {species.tier}</span>
      </p>
      <h2>{species.name}</h2>
      <p className="name-traits">
        <span className="name-role">
          <Icon src={roleIcon(species.role)} />
          {species.role}
        </span>
        {species.elements.map((element) => <TypeBadge key={element} element={element} />)}
      </p>
      {children || (failedThrows > 0 && <p className="name-fails">Said no {failedThrows === 1 ? 'once' : `${failedThrows} times`}.<span> The chances below count that in.</span></p>)}
    </article>
  )
}
