import type { CSSProperties } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { elementIcon } from '../../lib/art'
import { CreatureImage } from '../../ui/CreatureImage'
import { Icon } from '../../ui/Icon'
import { StirringMark } from './evolution/StirringMark'
import { stirringOf } from './evolution/needs'
import './tile.css'

// The parts of a portrait, the holder is `.tile[data-tier]`
export function TileFace({ creature }: { creature: CreatureView }) {
  const { species, level, star } = creature
  const stirring = stirringOf(creature)
  return (
    <>
      <span className="tile-art" data-place={species.elements[0]}>
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={creature.bond.look} alive={{ seed: creature.id, nature: creature.bond.nature }} />
      </span>
      <span className="tile-frame" aria-hidden />
      <span className="tile-stars" style={{ '--stars': star } as CSSProperties} aria-hidden />
      <span className="tile-level">
        <small>Lv</small> {level}
      </span>
      <span className="tile-kinds" aria-hidden>
        {species.elements.map((element) => <Icon key={element} src={elementIcon(element)} size={16} />)}
      </span>
      <span className="tile-name">{species.name}</span>
      {stirring && <StirringMark state={stirring} />}
    </>
  )
}
