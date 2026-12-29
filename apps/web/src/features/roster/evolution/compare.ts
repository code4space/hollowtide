import type { Balances, CreatureView, EvolutionPathView, PassiveView, Resource, SkillSlot, SpeciesView, Stats } from '@hollowtide/contracts'
import { STAT_ORDER } from '../creature/temperament'

type Changes = NonNullable<EvolutionPathView['changes']>
export interface ComparablePath extends EvolutionPathView { species: SpeciesView; changes: Changes }
export const isComparable = (path: EvolutionPathView): path is ComparablePath => path.species !== null && path.changes !== null

export const statChange = (before: Stats, after: Stats) =>
  STAT_ORDER.map((stat) => ({ stat, before: before[stat], after: after[stat], gain: after[stat] - before[stat] }))

export type Fate = 'new' | 'grown' | 'same'
export function fateOf(before: PassiveView | undefined, after: PassiveView): Fate {
  if (before?.name !== after.name) return 'new'
  return before.description === after.description ? 'same' : 'grown'
}

export interface GiftChange { kind: 'Knack' | 'Element' | 'Signature' | 'Ultimate' | 'Trait' | 'Role gift'; fate: Fate; before: PassiveView | undefined; after: PassiveView }
export function giftChanges({ skills, ultimate, trait, passive }: Pick<CreatureView, 'skills' | 'ultimate' | 'trait' | 'passive'>, next: Changes): GiftChange[] {
  const skillIn = (slot: SkillSlot) => skills.find((skill) => skill.slot === slot)
  const change = (kind: GiftChange['kind'], before: PassiveView | undefined, after: PassiveView): GiftChange => ({ kind, before, after, fate: fateOf(before, after) })
  const gifts = [
    change('Knack', skillIn('knack'), next.knack), change('Element', skillIn('element'), next.element),
    change('Signature', skillIn('signature'), next.signature), change('Ultimate', ultimate, next.ultimate), change('Trait', trait, next.trait), change('Role gift', passive, next.passive),
  ]
  // Everybody of a role has its gift, so only a new one is news
  return gifts.filter(({ kind, fate }) => kind !== 'Role gift' || fate !== 'same')
}

export interface Price { resource: Resource | 'echoes'; amount: number; left: number | null }
export const pricesOf = ({ needs }: Pick<EvolutionPathView, 'needs'>, balances: Balances | undefined): Price[] =>
  needs.flatMap(({ cost, target }) => (cost ? [{ resource: cost, amount: target, left: balances && cost !== 'echoes' ? balances[cost] - target : null }] : []))
