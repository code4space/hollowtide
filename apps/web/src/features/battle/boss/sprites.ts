import type { BattleView } from '@hollowtide/contracts'
import { figureOf, foesOf, lookOf } from './figure'
import { pictureOf, showOf } from './registry'

// Giants have sheets of their own, one or more for every phase
export function spritesOf(battle: BattleView): string[] {
  const show = showOf(battle)
  if (!show) return battle.units.map(({ sprite }) => sprite)
  return battle.units.map((unit) => {
    const figure = unit.side === 1 && foesOf(battle).includes(unit) ? figureOf(show, battle, unit) : undefined
    return figure?.kind === 'giant' ? pictureOf(show.id, figure.sheet(lookOf(battle, unit, true))) : unit.sprite
  })
}
