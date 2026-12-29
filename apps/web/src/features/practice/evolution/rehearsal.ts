import type { Balances, CreatureView, EvolutionNeedKind, EvolutionNeedView, Resource } from '@hollowtide/contracts'
import type { Reaction } from '../../../life/reactions'
import { RESOURCE_NAMES } from '../../../lib/game'
import sample from './sample.json'

// Built from the server's own rules by sample.test.ts
export const LINE = sample as unknown as readonly [CreatureView, CreatureView]
export const TAPS = 2
const BEGUN = 0.5

export type Taps = Partial<Record<EvolutionNeedKind, number>>
export const NO_TAPS: Taps = {}

const allNeeds = ({ evolutions }: CreatureView) => evolutions.flatMap(({ needs }) => needs)
export const kindsIn = (creature: CreatureView) => [...new Set(allNeeds(creature).map(({ kind }) => kind))]
export const tapsFor = (creature: CreatureView, kind: EvolutionNeedKind) =>
  (allNeeds(creature).every((need) => need.kind !== kind || need.target === 1) ? 1 : TAPS)

// Everybody starts half way, so a rehearsal stays short
function played(need: EvolutionNeedView, taps: number): EvolutionNeedView {
  const share = need.target === 1 ? taps : BEGUN + (taps / TAPS) * (1 - BEGUN)
  const progress = Math.min(need.target, Math.floor(need.target * share))
  return { ...need, known: true, progress, met: progress >= need.target }
}

export function rehearse(creature: CreatureView, taps: Taps): CreatureView {
  const evolutions = creature.evolutions.map((path) => {
    const needs = path.needs.map((need) => played(need, taps[need.kind] ?? 0))
    return { ...path, needs, ready: needs.every(({ met }) => met) }
  })
  const level = Math.max(...evolutions.flatMap(({ needs }) => needs).map(({ kind, progress }) => (kind === 'level' ? progress : 1)))
  return { ...creature, level, evolutions }
}

// A purse for show, with exactly what was put aside
export function purseOf({ evolutions }: CreatureView): Balances {
  const costs = evolutions.flatMap(({ needs }) => needs).flatMap(({ cost, progress }) => (cost ? [[cost, progress] as const] : []))
  const empty = Object.fromEntries(Object.keys(RESOURCE_NAMES).map((resource) => [resource, 0])) as Record<Resource, number>
  return { ...empty, ...Object.fromEntries(costs) }
}

export const DEEDS: Partial<Record<EvolutionNeedKind, { label: string; react: Reaction }>> = {
  level: { label: 'Train a little', react: 'practised' },
  dust: { label: 'Put dust aside', react: 'gifted' },
  memory: { label: 'Fight side by side', react: 'win' },
  keepsake: { label: 'Find a Bell Shard', react: 'liked' },
  bond: { label: 'Spend time together', react: 'petted' },
  amber: { label: 'Bring up some amber', react: 'gifted' },
  echoes: { label: 'Listen for echoes', react: 'liked' },
  trial: { label: 'Meet its reflection', react: 'win' },
}
