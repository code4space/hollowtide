import type { BattleView, UnitView } from '@hollowtide/contracts'
import type { Frame } from '../frame'
import type { Figure, Giant, Look, SleeperShow } from './types'

const PHASES = { ready: 0, strike: 1, impact: 2 } as const

export const foesOf = ({ units }: Pick<BattleView, 'units'>) => units.filter(({ side }) => side === 1)
export const figureOf = (show: SleeperShow, battle: BattleView, unit: UnitView): Figure | undefined => show.figures[foesOf(battle).indexOf(unit)]
export const lookOf = (battle: BattleView, unit: UnitView, wide: boolean, frame?: Frame): Look =>
  ({ battle, unit, wide, phase: battle.boss?.phase ?? 1, asleep: unit.hp <= 0 && frame?.boss?.moment !== 'reels' })
export const isRaised = ({ hp, intent }: UnitView) => hp > 0 && Boolean(intent?.raised)

// Told poses first, then its own move, then how it is
export function poseOf(show: SleeperShow, giant: Giant, look: Look, frame?: Frame): string {
  const { unit } = look
  const told = frame?.boss?.poses?.[unit.id]
  if (told) return told
  const rest = giant.rest(look)
  if (unit.hp <= 0) return rest
  const { action } = frame ?? {}
  const move = action?.skillId ? show.moves[action.skillId] : undefined
  if (move && action && !unit.broken) {
    const poses = action.unit === unit.id ? move.poses : unit.boss ? move.lead : undefined
    if (poses) return poses[PHASES[action.phase]]
  }
  const calm = rest === 'idle'
  return calm && frame?.hurt === unit.id ? 'hurt' : rest
}

// Whom it looks at
export function watched(battle: BattleView, frame?: Frame): string | null {
  const { action } = frame ?? {}
  const foe = action && battle.units.find(({ id }) => id === action.unit)
  if (foe?.side === 0) return foe.id
  if (foe) return action!.targets[0] ?? null
  return foesOf(battle).find(isRaised)?.intent?.targetId ?? battle.activeUnit
}
