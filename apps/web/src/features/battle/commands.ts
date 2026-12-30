import type { BattleView, UnitView } from '@hollowtide/contracts'

export const ULTIMATE_COST = 100

export const isAlive = (unit: UnitView) => unit.hp > 0

export const alliesOf = (battle: BattleView) => battle.units.filter((unit) => unit.side === 0 && isAlive(unit))
export const enemiesOf = (battle: BattleView) => battle.units.filter((unit) => unit.side === 1 && isAlive(unit))

export const fallenOf = (battle: BattleView) => battle.units.filter((unit) => unit.side === 0 && !isAlive(unit))
export const isVisible = (unit: UnitView) => !unit.effects.hidden

// taunting enemies must be targeted
export function targetableEnemies(battle: BattleView): UnitView[] {
  const enemies = enemiesOf(battle)
  const taunting = enemies.filter((unit) => unit.effects.taunting)
  return taunting.length ? taunting : enemies
}

export const ultimateReady = (battle: BattleView) => battle.momentum[0] >= ULTIMATE_COST

export function playerActor(battle: BattleView): UnitView | null {
  if (battle.winner !== null) return null
  return battle.units.find((unit) => unit.id === battle.activeUnit && unit.side === 0) ?? null
}
