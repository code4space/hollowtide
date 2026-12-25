import type { CreatureView } from '@hollowtide/contracts'
import { TypeList } from '../../../ui/TypeBadge'
import { giftChanges, type ComparablePath, type Fate } from './compare'

const TAGS: Record<Fate, string> = { new: 'New', grown: 'Grown', same: 'Stays' }

export function GiftCompare({ creature, path }: { creature: CreatureView; path: ComparablePath }) {
  const { species: next, changes } = path
  const { species } = creature
  return (
    <div className="evo-gift-compare">
      <div className="evo-nature-compare">
        <p>
          <strong>Role</strong>
          {next.role === species.role ? `Still ${next.role}` : <><s>{species.role}</s> {next.role}</>}
        </p>
        <TypeList elements={next.elements} label={next.elements.length > 1 ? 'Elements' : 'Element'} />
        <TypeList elements={next.weakTo} label="Will fear" />
      </div>
      <ul>
        {giftChanges(creature, changes).map(({ kind, fate, before, after }) => (
          <li key={kind} data-fate={fate}>
            <p className="evo-gift-tag">{kind}<b>{TAGS[fate]}</b></p>
            <h3>{fate === 'new' && before && <s>{before.name}</s>} {after.name}</h3>
            <p>{after.description}.</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
