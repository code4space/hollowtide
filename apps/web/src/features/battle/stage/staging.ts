import type { UnitView } from '@hollowtide/contracts'
import type { SpritePose } from '../../../ui/CreatureSprite'
import type { Blow } from '../blow'
import type { Frame } from '../frame'
import type { Placement, Places } from './layout'
import { MOVES, type Spot } from './moves'
import { sceneOf } from '../fx/show/scenes'

export interface Staging {
  pose: SpritePose
  // Offset toward a melee target
  dx: number
  dy: number
  hurtKey?: string
  // What hit it
  blow?: Blow
  shifting?: boolean
  // Animation of an ultimate
  act?: string
}

// Reduced motion stays in place
export type Reach = 'beside' | 'before' | 'stay'

// Bodies overlap a little at contact
const CONTACT = 0.86
// On a phone they meet front to back
const DEPTH = 0.42

function lunge(unit: UnitView, frame: Frame | undefined, places: Places, reach: Reach) {
  const action = frame?.action
  const stepsOut = action && action.unit === unit.id && (action.style === 'melee' || action.style === 'ultimate')
  const own = places[unit.id]!
  const target = stepsOut ? places[action.targets[0]!] : undefined
  // Struck down out there, it is thrown back
  if (!target || target === own || unit.hp <= 0 || reach === 'stay' || action!.phase === 'ready') return { dx: 0, dy: 0 }
  const near = unit.side === 0 ? 1 : -1
  if (reach === 'before') return { dx: Math.round(middleOf(target) - middleOf(own)), dy: Math.round(target.feet - own.feet + near * DEPTH * target.body.h) }
  return { dx: meet(own, target, near === 1 ? -1 : 1), dy: Math.round(target.feet - own.feet + near * 4 * own.scale) }
}

// Where an ultimate takes the caster
function standsAt(spot: Spot, unit: UnitView, frame: Frame, places: Places, reach: Reach) {
  const own = places[unit.id]!
  const near = unit.side === 0 ? 1 : -1
  const foes = frame.battle.units.filter(({ side, hp }) => side !== unit.side && hp > 0).map(({ id }) => places[id]!)
  const beside = (target: Placement) =>
    reach === 'before' ? { dx: Math.round(middleOf(target) - middleOf(own)), dy: Math.round(target.feet - own.feet + near * DEPTH * target.body.h) }
      : { dx: meet(own, target, near === 1 ? -1 : 1), dy: Math.round(target.feet - own.feet + near * 4 * own.scale) }
  if (reach === 'stay' || spot === 'home') return { dx: 0, dy: 0 }
  if (spot === 'back') return reach === 'before' ? { dx: 0, dy: Math.round(near * 10 * own.scale) } : { dx: Math.round(-near * 14 * own.scale), dy: 0 }
  const id = spot === 'each' ? (frame.show?.at ?? frame.hurt) : frame.action?.targets[0]
  const target = id ? places[id] : undefined
  if (spot === 'over') return target ? { dx: Math.round(middleOf(target) - middleOf(own)), dy: Math.round(target.feet - own.feet + near * 4 * own.scale) } : { dx: 0, dy: 0 }
  if (spot === 'target' || spot === 'each') return target && target !== own ? beside(target) : { dx: 0, dy: 0 }
  if (!foes.length) return { dx: 0, dy: 0 }
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  const middle = { dx: Math.round(mean(foes.map(middleOf)) - middleOf(own)), dy: Math.round(mean(foes.map(({ feet }) => feet)) - own.feet) }
  if (spot === 'foes') return middle
  return reach === 'before' ? { dx: Math.round(middle.dx * 1.4), dy: Math.round(middle.dy * 2.1) } : { dx: Math.round(middle.dx * 2.3), dy: middle.dy }
}

// The body in an ultimate, from its first breath to the last blow
function inShow(unit: UnitView, frame: Frame, places: Places, reach: Reach): Partial<Staging> | null {
  const { action } = frame
  if (action?.style !== 'ultimate' || action.unit !== unit.id || !action.skillId || unit.hp <= 0) return null
  const [rise, strike] = MOVES[sceneOf(action.skillId).move]
  const half = action.phase === 'ready' ? rise : strike
  // Runs past them once, then stands at home again
  if (half.spot === 'beyond' && action.phase === 'impact') return { dx: 0, dy: 0, act: 'appear', pose: 'idle' }
  // Lets go of what it had in its mouth
  if (half.spot === 'over' && action.phase === 'impact') return { dx: 0, dy: 0, act: reach === 'stay' ? undefined : 'shrink', pose: 'idle' }
  return { ...standsAt(half.spot, unit, frame, places, reach), act: reach === 'stay' ? undefined : half.act, pose: half.pose }
}

// Teammates who join in
function inCrew(unit: UnitView, { action, battle }: Frame, reach: Reach): Partial<Staging> | null {
  if (action?.style !== 'ultimate' || action.phase !== 'strike' || !action.skillId || action.unit === unit.id || unit.hp <= 0 || reach === 'stay') return null
  const { crew } = sceneOf(action.skillId)
  return crew && battle.units.find(({ id }) => id === action.unit)?.side === unit.side ? { act: crew } : null
}

const middleOf = ({ body }: Placement) => body.x + body.w / 2
const meet = (own: Placement, target: Placement, away: 1 | -1) =>
  Math.round(middleOf(target) + (away * (target.body.w + own.body.w) * CONTACT) / 2 - middleOf(own))

// How it gathers itself, and how it lets go
function plainAct(unit: UnitView, { action }: Frame, reach: Reach): Partial<Staging> | null {
  if (!action || action.unit !== unit.id || action.style === 'ultimate' || action.style === 'guard' || unit.hp <= 0 || reach === 'stay') return null
  if (action.phase === 'ready') return { act: action.style === 'melee' ? 'coil' : 'gather' }
  return action.phase === 'strike' ? { act: action.style === 'melee' ? 'lunge' : 'kick' } : null
}

// Between the blow and whoever it was meant for
function inFront(unit: UnitView, { guards }: Frame, places: Places, reach: Reach): Partial<Staging> | null {
  const other = guards?.unit === unit.id && unit.hp > 0 && reach !== 'stay' ? places[guards.for] : undefined
  if (!other) return null
  const own = places[unit.id]!
  const towards = unit.side === 0 ? 1 : -1
  const gap = reach === 'before' ? 0 : towards * own.body.w * 0.4
  return { dx: Math.round(middleOf(other) + gap - middleOf(own)), dy: Math.round(other.feet - own.feet + (reach === 'before' ? towards * -10 : 4) * own.scale), act: 'stepIn' }
}

function poseOf(unit: UnitView, frame: Frame | undefined): SpritePose {
  if (unit.hp <= 0 || frame?.hurt === unit.id || frame?.crack === unit.id) return 'hurt'
  const action = frame?.action
  if (action?.unit !== unit.id) return 'idle'
  const physical = action.style === 'melee' || action.style === 'ultimate'
  if (!physical) return 'cast'
  return action.phase === 'ready' ? 'windup' : 'strike'
}

export function stagingOf(unit: UnitView, frame: Frame | undefined, places: Places, beat: string, reach: Reach): Staging {
  const shifting = unit.boss && (frame?.shift || frame?.entrance === 'boss')
  return {
    ...lunge(unit, frame, places, reach),
    pose: shifting ? 'cast' : poseOf(unit, frame),
    ...(frame && plainAct(unit, frame, reach)),
    ...(frame && inFront(unit, frame, places, reach)),
    ...(frame && inShow(unit, frame, places, reach)),
    ...(frame && inCrew(unit, frame, reach)),
    hurtKey: frame?.hurt === unit.id ? beat : undefined,
    blow: frame?.hurt === unit.id ? frame.blow : undefined,
    shifting,
  }
}
