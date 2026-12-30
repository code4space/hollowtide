import type { CreatureView, EvolveResult, PassiveView, SkillView } from '@hollowtide/contracts'
import { statChange, type Fate } from '../evolution/compare'

export interface News { id: string; kind: string; fate: Exclude<Fate, 'same'>; name: string; text: string }

const KINDS: Record<SkillView['slot'], string> = { knack: 'Knack', element: 'Element', signature: 'Signature' }
type Before = Pick<CreatureView, 'skills' | 'ultimate' | 'trait' | 'passive'>

const passiveNews = (kind: string, before: PassiveView, after: PassiveView): News[] =>
  before.name === after.name ? [] : [{ id: kind, kind, fate: 'new', name: after.name, text: after.description }]

// Only what is different now, in the order it is told
export function newsOf(before: Before, { creature }: Pick<EvolveResult, 'creature'>): News[] {
  const skills = creature.skills.flatMap((skill): News[] => {
    const known = before.skills.find(({ id }) => id === skill.id)
    if (known && known.description === skill.description) return []
    return [{ id: skill.id, kind: KINDS[skill.slot], fate: known ? 'grown' : 'new', name: skill.name, text: skill.description }]
  })
  return [...skills, ...passiveNews('Ultimate', before.ultimate, creature.ultimate), ...passiveNews('Trait', before.trait, creature.trait), ...passiveNews(`${creature.species.role} gift`, before.passive, creature.passive)]
}

export const gainsOf = ({ from, creature }: Pick<EvolveResult, 'from' | 'creature'>) => statChange(from.stats, creature.stats)
