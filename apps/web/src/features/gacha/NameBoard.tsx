import type { ReactNode } from 'react'
import type { EncounterView, Tier } from '@hollowtide/contracts'
import { roleIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { TypeBadge } from '../../ui/TypeBadge'
import type { Size } from './scene/layout'
import { MEETING_WORDS } from './words'

// Wood for the many, night glass for the few, metal for the rare
const BOARDS: Record<Tier, string> = {
  1: 'timber', 2: 'timber', 3: 'timber', 4: 'board board-chart', 5: 'board board-chart', 6: 'brass', 7: 'board board-coral', 8: 'board board-tide',
}

interface Props {
  guest: EncounterView
  size: Size
  // It has just turned a charm down
  refused: boolean
  // Its answer, where the page has room for it here
  children?: ReactNode
}

export function NameBoard({ guest, size, refused, children }: Props) {
  const { species: { tier, name, role, elements }, epithet, failedThrows, meeting } = guest
  return (
    <div className="name-place" data-testid="encounter-card">
      <article className={`name-board ${BOARDS[tier]}`} data-rank={tier}>
        <p className="name-tier" data-tier={tier}>
          <span>Tier {tier}</span>
        </p>
        <h2>{name}</h2>
        {size !== 'low' && <p className="name-epithet">{epithet}</p>}
        <p className="name-traits">
          <span className="name-role">
            <Icon src={roleIcon(role)} />
            {role}
          </span>
          {elements.map((element) => <TypeBadge key={element} element={element} />)}
        </p>
        {!refused && failedThrows > 0 && <p className="name-fails">Said no {failedThrows === 1 ? 'once' : `${failedThrows} times`}. The chances below count that in.</p>}
      </article>
      <p className="meeting-tag" data-meeting={meeting}>{MEETING_WORDS[meeting]}</p>
      {children}
    </div>
  )
}
