import { memo, type CSSProperties } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetCompanionQuery, useGetPlayerQuery } from '../../api/endpoints'
import { elementIcon, emblemOf, masteryIcon, originIcon, rankIcon, roleIcon, statIcon } from '../../lib/art'
import { CreatureImage } from '../../ui/CreatureImage'
import { Icon } from '../../ui/Icon'
import { useFeature } from '../bond'
import { StirringMark } from './evolution/StirringMark'
import { stirringOf } from './evolution/needs'
import { RarityMark } from './RarityMark'
import { HOUSE_CREST, RADIANT } from './tileLabel'
import './tile.css'

// Only the team is asked, one question each
function WishDot({ id }: { id: string }) {
  const wishing = useFeature('bonds')
  const inTeam = useGetPlayerQuery().data?.loadout.includes(id) ?? false
  const wishes = useGetCompanionQuery(id, { skip: !wishing || !inTeam }).data?.wishes ?? []
  return wishes.some(({ granted }) => !granted) && <span className="tile-wish" title="It has a wish today" data-testid="tile-wish" />
}

// Where it comes from, and the crest of a family known by heart
const Seals = ({ creature: { origin, mastery } }: { creature: CreatureView }) => (
  <span className="tile-seals" aria-hidden>
    {mastery.rank === HOUSE_CREST && <Icon src={masteryIcon(mastery.rank)} />}
    {origin && <Icon src={originIcon(origin)} />}
  </span>
)

interface Props {
  creature: CreatureView
  // Its place in the team, counted from 1
  place?: number | null
  // Differ from its own where all fight at one level
  level?: number
  power?: number
}

// The parts of a portrait, the holder is `.tile[data-tier]`
export const TileFace = memo(function TileFace({ creature, place = null, level = creature.level, power = creature.power }: Props) {
  const { species, star, bond, awayUntil } = creature
  const caring = useFeature('care')
  const stirring = stirringOf(creature)
  return (
    <>
      <span className="tile-art" data-place={species.elements[0]}>
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={bond.look} alive={{ seed: creature.id, nature: bond.nature }} />
      </span>
      <span className="tile-frame" aria-hidden />
      {bond.rank === 5 && <span className="tile-gold" data-testid="tile-gold" aria-hidden />}
      {star >= RADIANT && <span className="tile-radiant" data-testid="tile-radiant" aria-hidden />}
      <span className="tile-stars" style={{ '--stars': star } as CSSProperties} aria-hidden />
      <span className="tile-kinds" aria-hidden>
        <Icon src={roleIcon(species.role)} />
        {species.elements.map((element) => <Icon key={element} src={elementIcon(element)} />)}
      </span>
      {caring && bond.rank > 0 && <span className="tile-bond" aria-hidden><Icon src={rankIcon(bond.rank)} /></span>}
      <Seals creature={creature} />
      {awayUntil !== null && <span className="tile-away" data-testid="tile-away" aria-hidden><Icon src={emblemOf('mill')} />At the mill</span>}
      <span className="tile-line" aria-hidden>
        <span><small>Lv</small> {level}</span>
        <span className="tile-power"><Icon src={statIcon('power')} size={16} />{power}</span>
      </span>
      <span className="tile-name">{species.name}</span>
      <RarityMark tier={species.tier} />
      {stirring && <StirringMark state={stirring} />}
      {place !== null && <span className="tile-pennant" data-testid="tile-place" aria-hidden>{place}</span>}
      <WishDot id={creature.id} />
    </>
  )
})
