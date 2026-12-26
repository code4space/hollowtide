import type { ReactNode } from 'react'
import type { EncounterView, Tier } from '@hollowtide/contracts'
import { natureIcon, roleIcon } from '../../lib/art'
import { NATURE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { TypeBadge } from '../../ui/TypeBadge'
import { Crest } from './Crest'
import type { Size } from './scene/layout'
import { RARITY_NAMES } from '../roster/rarity'
import { MEETING_NOTES, MEETING_WORDS } from './words'

// Wood for the many, night glass for the few, metal for the rare
export const BOARDS: Record<Tier, string> = {
  1: 'timber', 2: 'timber', 3: 'timber', 4: 'board board-chart', 5: 'board board-chart', 6: 'brass', 7: 'board board-coral', 8: 'board board-tide',
}

// Its answer goes below, where the page has room for it here
interface Props { guest: EncounterView; size: Size; children?: ReactNode }

export function NameBoard({ guest, size, children }: Props) {
  const { species: { tier, name, role, elements }, epithet, meeting, nature, trail, favoured } = guest
  return (
    <div className="name-place" data-testid="encounter-card">
      <article className={`name-board ${BOARDS[tier]}`} data-rank={tier}>
        <p className="name-tier" data-tier={tier}>
          <Crest tier={tier} />
          <span>{RARITY_NAMES[tier]}</span>
          <small>Tier {tier}</small>
        </p>
        <h2>{name}</h2>
        {size !== 'low' && <p className="name-epithet">{epithet}</p>}
        <p className="name-traits">
          <span className="name-role"><Icon src={roleIcon(role)} />{role}</span>
          {elements.map((element) => <TypeBadge key={element} element={element} />)}
          {nature && <span className="name-role"><Icon src={natureIcon(nature)} />{NATURE_NAMES[nature]}</span>}
        </p>
      </article>
      <ul className="name-tags" aria-label="What brings it here">
        <li data-kind={meeting} title={MEETING_NOTES[meeting]}>{MEETING_WORDS[meeting]}</li>
        {trail && <li data-kind="trail" title="It got away once, and trusts you a little already.">It came back</li>}
        {favoured && <li data-kind="tide" title="The tide of the day brings its element more often.">Today&apos;s tide</li>}
      </ul>
      {children}
    </div>
  )
}
