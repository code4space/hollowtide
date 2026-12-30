import type { BattleView, IntentView, UnitView } from '@hollowtide/contracts'

export const isAsleep = ({ status }: UnitView) => status?.kind === 'sleep'

// Whom an announced move will reach
export function intentTargets(battle: BattleView, unit: UnitView): UnitView[] {
  if (!unit.intent || unit.hp <= 0 || isAsleep(unit)) return []
  const { label, targetId, hits } = unit.intent
  const standing = battle.units.filter(({ hp }) => hp > 0)
  if (hits?.length) return standing.filter(({ id }) => hits.some((hit) => hit.id === id))
  const reach = unit.skills.find(({ name }) => name === label)?.target
  if (reach === 'foes') return standing.filter(({ side }) => side !== unit.side)
  if (reach === 'team' || reach === 'self') return []
  return standing.filter(({ id }) => id === targetId)
}

export interface Threat {
  foes: UnitView[]
  // What all of them together are likely to do, after the barrier
  damage: number
  falls: boolean
  danger: IntentView['danger']
}
const RANKS = ['low', 'medium', 'high'] as const

// What the other side has in store for one of yours
export function threatTo(battle: BattleView, unit: UnitView): Threat | null {
  if (unit.side !== 0 || unit.hp <= 0) return null
  const foes = battle.units.filter((other) => other.side === 1 && intentTargets(battle, other).some(({ id }) => id === unit.id))
  if (!foes.length) return null
  const total = foes.reduce((sum, { intent }) => sum + (intent!.hits?.find(({ id }) => id === unit.id)?.damage ?? 0), 0)
  const damage = Math.max(0, total - unit.barrier)
  return { foes, damage, falls: damage >= unit.hp, danger: RANKS[Math.max(...foes.map(({ intent }) => RANKS.indexOf(intent!.danger)))]! }
}
