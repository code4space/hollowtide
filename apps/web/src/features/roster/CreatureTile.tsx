import type { CSSProperties } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetCompanionQuery, useGetPlayerQuery } from '../../api/endpoints'
import { elementIcon, natureIcon, rankIcon } from '../../lib/art'
import { CreatureImage } from '../../ui/CreatureImage'
import { Icon } from '../../ui/Icon'
import { useFeature } from '../bond'
import { StirringMark } from './evolution/StirringMark'
import { stirringOf } from './evolution/needs'
import './tile.css'

// Only the team is asked, one question each
function WishDot({ id }: { id: string }) {
  const wishing = useFeature('bonds')
  const inTeam = useGetPlayerQuery().data?.loadout.includes(id) ?? false
  const wishes = useGetCompanionQuery(id, { skip: !wishing || !inTeam }).data?.wishes ?? []
  return wishes.some(({ granted }) => !granted) && <span className="tile-wish" title="It has a wish today" data-testid="tile-wish" />
}

// The parts of a portrait, the holder is `.tile[data-tier]`
export function TileFace({ creature }: { creature: CreatureView }) {
  const { species, level, star, bond } = creature
  const caring = useFeature('care')
  const stirring = stirringOf(creature)
  return (
    <>
      <span className="tile-art" data-place={species.elements[0]}>
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={creature.bond.look} alive={{ seed: creature.id, nature: creature.bond.nature }} />
      </span>
      <span className="tile-frame" aria-hidden />
      {bond.rank === 5 && <span className="tile-gold" data-testid="tile-gold" aria-hidden />}
      {caring && (
        <span className="tile-bond" aria-hidden>
          {bond.rank > 0 && <Icon src={rankIcon(bond.rank)} />}
          <Icon src={natureIcon(bond.nature)} />
        </span>
      )}
      <span className="tile-stars" style={{ '--stars': star } as CSSProperties} aria-hidden />
      <span className="tile-level">
        <small>Lv</small> {level}
      </span>
      <span className="tile-kinds" aria-hidden>
        {species.elements.map((element) => <Icon key={element} src={elementIcon(element)} size={16} />)}
      </span>
      <span className="tile-name">{species.name}</span>
      {stirring && <StirringMark state={stirring} />}
      <WishDot id={creature.id} />
    </>
  )
}
