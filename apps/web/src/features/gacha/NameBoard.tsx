import type { ReactNode } from 'react'
import type { EncounterView } from '@hollowtide/contracts'
import { natureIcon, originIcon, roleIcon } from '../../lib/art'
import { NATURE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { TypeBadge } from '../../ui/TypeBadge'
import { BOARDS } from './boards'
import { Crest } from './Crest'
import type { Size } from './scene/layout'
import { RARITY_NAMES } from '../roster/rarity'
import { GROWN_SEAL, grownWords, MEETING_NOTES, MEETING_WORDS } from './words'

// Its answer goes below, where the page has room for it here
interface Props { guest: EncounterView; size: Size; children?: ReactNode }

export function NameBoard({ guest, size, children }: Props) {
  const { species: { tier, name, role, elements }, epithet, meeting, nature, trail, favoured, grown } = guest
  return (
    <div className="name-place" data-guide-keep="words" data-testid="encounter-card">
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
        {grown && <li data-kind="grown" title={grownWords(name, grown.level)} data-testid="grown-seal"><Icon src={originIcon('grown')} />{GROWN_SEAL}, level {grown.level}</li>}
        <li data-kind={meeting} title={MEETING_NOTES[meeting]}>{MEETING_WORDS[meeting]}</li>
        {trail && <li data-kind="trail" title="It got away once, and trusts you a little already.">It came back</li>}
        {favoured && <li data-kind="tide" title="The tide of the day brings its element more often.">Today&apos;s tide</li>}
      </ul>
      {children}
    </div>
  )
}
