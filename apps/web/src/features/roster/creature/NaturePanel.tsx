import type { CreatureView, PassiveView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../../api/endpoints'
import { roleIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TypeList } from '../../../ui/TypeBadge'
import { StatRows } from './StatRows'
import { StoryTeaser } from './StoryTeaser'
import { effectOf } from './temperament'
import './nature.css'

const Gift = ({ kicker, icon, gift }: { kicker: string; icon: string; gift: PassiveView }) => (
  <li>
    <Icon src={icon} />
    <div>
      <p className="roost-gift-kicker">{kicker}</p>
      <h3>{gift.name}</h3>
      <p>{gift.description}.</p>
    </div>
  </li>
)

export function NaturePanel({ creature, onCompare }: { creature: CreatureView; onCompare: () => void }) {
  const hasAlmanac = useGetPlayerQuery().data?.journey.open.includes('almanac') ?? false
  const { species, temperament, trait, passive, wins } = creature
  return (
    <>
      <section aria-labelledby="stats-title">
        <header className="roost-kin-title">
          <h2 id="stats-title">Strengths</h2>
          <Button tone="dark" hint="c" onClick={onCompare} data-testid="compare-kin">Compare with...</Button>
        </header>
        <StatRows creature={creature} />
        <p className="roost-nature-line"><strong>{temperament.name} temperament.</strong> {effectOf(temperament)}.</p>
      </section>
      <section aria-labelledby="gifts-title">
        <h2 id="gifts-title" className="roost-kin-title">What sets it apart</h2>
        <ul className="roost-gifts">
          <Gift kicker="Trait" icon={uiIcon('paw')} gift={trait} />
          <Gift kicker={`${species.role} gift`} icon={roleIcon(species.role)} gift={passive} />
        </ul>
        <div className="roost-matchups">
          <TypeList elements={species.weakTo} label="Fears" />
          <TypeList elements={species.resists} label="Shrugs off" />
        </div>
      </section>
      <section aria-labelledby="story-title">
        <h2 id="story-title" className="roost-kin-title">Its story</h2>
        <p>{wins === 0 ? 'You have not won a battle together yet.' : wins === 1 ? 'You have won one battle together.' : `You have won ${wins} battles together.`}</p>
        {hasAlmanac && <StoryTeaser species={species} />}
      </section>
    </>
  )
}
