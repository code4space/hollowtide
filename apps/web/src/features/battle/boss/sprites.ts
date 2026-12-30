import type { BattleView, BossPhase, UnitView } from '@hollowtide/contracts'
import { figureOf, foesOf, lookOf } from './figure'
import { pictureOf, showOf } from './registry'
import type { Giant } from './types'

const PHASES: BossPhase[] = [1, 2, 3]
// All of them at once, so nothing is fetched in the middle of a fight
function sheetsOf(giant: Giant, battle: BattleView, unit: UnitView): string[] {
  const look = lookOf(battle, unit, true)
  return [...new Set(PHASES.flatMap((phase) => [false, true].map((asleep) => giant.sheet({ ...look, phase, asleep }))))]
}

export function spritesOf(battle: BattleView): string[] {
  const show = showOf(battle)
  if (!show) return battle.units.map(({ sprite }) => sprite)
  return battle.units.flatMap((unit) => {
    const figure = foesOf(battle).includes(unit) ? figureOf(show, battle, unit) : undefined
    return figure?.kind === 'giant' ? sheetsOf(figure, battle, unit).map((name) => pictureOf(show.id, name)) : [unit.sprite]
  })
}
// Giants have no sheet among the creatures
export const isGiant = (battle: BattleView, unit: UnitView) => {
  const show = showOf(battle)
  return Boolean(show && unit.side === 1 && figureOf(show, battle, unit)?.kind === 'giant')
}
