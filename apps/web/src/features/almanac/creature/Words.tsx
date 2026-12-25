import { Link } from 'react-router-dom'
import type { AlmanacBranch, AlmanacEntry, AlmanacPage } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TypeList } from '../../../ui/TypeBadge'
import { Paws } from '../chapter/Paws'
import { STEPS } from '../chapters'
import { Abilities } from './Abilities'
import { FamilyTree } from './FamilyTree'
import { Knowledge } from './Knowledge'
import { LastPage } from './LastPage'
import { Note } from './Note'
import { Passage } from './Passage'
import { Secrets } from './Secrets'
import { StuckPages } from './StuckPages'

function Heading({ entry, creatureId }: { entry: AlmanacEntry; creatureId: string | null }) {
  const { species, epithet, rumour, knowledge } = entry
  if (!species) {
    return (
      <header className="creature-head">
        <h2 data-testid="almanac-name">Not met yet</h2>
        <p className="creature-rumour" data-testid="almanac-rumour">{rumour}</p>
      </header>
    )
  }
  return (
    <header className="creature-head">
      <h2 data-testid="almanac-name">{species.name}</h2>
      <p className="creature-epithet">{epithet}</p>
      <div className="creature-facts">
        <TypeList elements={species.elements} />
        <span className="creature-role">{species.role}</span>
        <span className="creature-known"><Paws level={knowledge} /> {knowledge > 0 && STEPS[knowledge - 1]}</span>
        {creatureId && (
          <Link className="btn btn-small creature-visit" to={`/collection/${creatureId}`} data-testid="almanac-visit">
            <Icon src={uiIcon('paw')} /> Visit yours
          </Link>
        )}
      </div>
    </header>
  )
}

interface Props {
  entry: AlmanacEntry
  page: AlmanacPage | undefined
  // Without the forms nobody has heard of
  family: readonly AlmanacBranch[]
}

export function Words({ entry, page, family }: Props) {
  if (!page) return <><Heading entry={entry} creatureId={null} /><div className="creature-waiting" aria-busy="true" aria-label="Unfolding the page">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div></>
  const { origin, nature, habitat, diet, gift, growth, note, skills, ultimate, trait, passive, secrets, knowledge } = page
  const closed = !origin && !nature && !growth && !skills
  return (
    <article className="creature-words">
      <Heading entry={entry} creatureId={page.creatureId} />
      <Passage title="Origin" text={origin} initial={entry.chapter} />
      <Passage title="Nature" text={nature} />
      {note && <Note {...note} />}
      {(habitat || diet) && (
        <section className="passage passage-pair">
          {habitat && <div><h3>Habitat</h3><p>{habitat}</p></div>}
          {diet && <div><h3>Diet</h3><p>{diet}</p></div>}
        </section>
      )}
      {closed && <StuckPages title={entry.species ? 'Its origin, nature and abilities' : 'Everything else about it'} next={knowledge.next} />}
      <Passage title="What makes it special" text={gift} />
      {!closed && !gift && <StuckPages title="What makes it special" next={knowledge.next} small />}
      <Passage title="Growing up" text={growth} />
      <Abilities skills={skills} ultimate={ultimate} trait={trait} passive={passive} />
      {secrets.length > 0 && <Secrets id={entry.id} secrets={secrets} />}
      {family.length > 1 && <FamilyTree family={family} />}
      <Knowledge {...knowledge} />
      {page.bondPage && <LastPage {...page.bondPage} />}
    </article>
  )
}
