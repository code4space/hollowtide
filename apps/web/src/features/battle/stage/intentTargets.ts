import type { BattleView, UnitView } from '@hollowtide/contracts'

export const isAsleep = ({ status }: UnitView) => status?.kind === 'sleep'

// Whom an announced move will reach
export function intentTargets(battle: BattleView, unit: UnitView): UnitView[] {
  if (!unit.intent || unit.hp <= 0 || isAsleep(unit)) return []
  const { label, targetId } = unit.intent
  const reach = unit.skills.find(({ name }) => name === label)?.target
  const standing = battle.units.filter(({ hp }) => hp > 0)
  if (reach === 'foes') return standing.filter(({ side }) => side !== unit.side)
  if (reach === 'team' || reach === 'self') return []
  return standing.filter(({ id }) => id === targetId)
}
