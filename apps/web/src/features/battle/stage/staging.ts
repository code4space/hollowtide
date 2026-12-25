import type { UnitView } from '@hollowtide/contracts'
import type { SpritePose } from '../../../ui/CreatureSprite'
import type { Frame } from '../frame'
import type { Placement, Places } from './layout'

export interface Staging {
  pose: SpritePose
  // Offset toward a melee target
  dx: number
  dy: number
  hurtKey?: string
  shifting?: boolean
}

// Reduced motion stays in place
export type Reach = 'beside' | 'before' | 'stay'

// Bodies overlap a little at contact
const CONTACT = 0.86
// On a phone they meet front to back
const DEPTH = 0.42

function lunge(unit: UnitView, frame: Frame | undefined, places: Places, reach: Reach) {
  const action = frame?.action
  const stepsOut = action && action.unit === unit.id && (action.style === 'melee' || action.style === 'finisher')
  const own = places[unit.id]!
  const target = stepsOut ? places[action.targets[0]!] : undefined
  if (!target || target === own || reach === 'stay' || action!.phase === 'ready') return { dx: 0, dy: 0 }
  const near = unit.side === 0 ? 1 : -1
  if (reach === 'before') return { dx: Math.round(middleOf(target) - middleOf(own)), dy: Math.round(target.feet - own.feet + near * DEPTH * target.body.h) }
  return { dx: meet(own, target, near === 1 ? -1 : 1), dy: Math.round(target.feet - own.feet + near * 4 * own.scale) }
}

const middleOf = ({ body }: Placement) => body.x + body.w / 2
const meet = (own: Placement, target: Placement, away: 1 | -1) =>
  Math.round(middleOf(target) + (away * (target.body.w + own.body.w) * CONTACT) / 2 - middleOf(own))

function poseOf(unit: UnitView, frame: Frame | undefined): SpritePose {
  if (unit.hp <= 0 || frame?.hurt === unit.id || frame?.crack === unit.id) return 'hurt'
  const action = frame?.action
  if (action?.unit !== unit.id) return 'idle'
  const physical = action.style === 'melee' || action.style === 'finisher'
  if (!physical) return 'cast'
  return action.phase === 'ready' ? 'windup' : 'strike'
}

export function stagingOf(unit: UnitView, frame: Frame | undefined, places: Places, beat: string, reach: Reach): Staging {
  const shifting = unit.boss && (frame?.shift || frame?.entrance === 'boss')
  return {
    ...lunge(unit, frame, places, reach),
    pose: shifting ? 'cast' : poseOf(unit, frame),
    hurtKey: frame?.hurt === unit.id ? beat : undefined,
    shifting,
  }
}
