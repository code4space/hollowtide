import type { BattleEvent, BattleView, UnitView } from '@hollowtide/contracts'

type Condition = UnitView['conditions'][number]
const counted = (shown: Condition, known: Condition | undefined): Condition =>
  known ? { ...shown, description: known.description, stock: known.stock } : shown

// Events never say how much a condition holds, only the server's view does.
// Whoever still moves later keeps the old count until then
export function withCounts(battle: BattleView, event: BattleEvent, later: readonly BattleEvent[], final: BattleView | undefined): BattleView {
  if (!final || (event.t !== 'condition' && event.t !== 'turn')) return battle
  const movesLater = new Set(later.flatMap((one) => (one.t === 'move' ? [one.unit] : [])))
  const settles = (unit: string, id: string) => (event.t === 'condition' ? event.unit === unit && event.id === id : !movesLater.has(unit))
  return {
    ...battle,
    units: battle.units.map((unit) => {
      if (!unit.conditions.some(({ id }) => settles(unit.id, id))) return unit
      const known = final.units.find(({ id }) => id === unit.id)?.conditions ?? []
      return { ...unit, conditions: unit.conditions.map((one) => (settles(unit.id, one.id) ? counted(one, known.find(({ id }) => id === one.id)) : one)) }
    }),
  }
}
