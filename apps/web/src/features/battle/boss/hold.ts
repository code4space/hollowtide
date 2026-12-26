import type { BattleView } from '@hollowtide/contracts'
import type { Frame } from '../frame'
import type { Places } from '../stage/layout'
import type { Staging } from '../stage/staging'
import { figureOf, lookOf, poseOf } from './figure'
import type { SleeperShow } from './types'

// Only the feet are in the coil
const BELOW = 0.95

// A held friend hangs where the grip is, and comes back once it lets go
export function heldAt(show: SleeperShow, battle: BattleView, frame: Frame | undefined, places: Places): { unit: string; staging: Partial<Staging> } | null {
  const hold = show.holds?.(battle)
  const holder = hold && battle.units.find(({ id }) => id === hold.by)
  const figure = holder && figureOf(show, battle, holder)
  if (!hold || figure?.kind !== 'giant') return null
  const [own, arm] = [places[hold.unit], places[hold.by]]
  const look = lookOf(battle, holder!, true, frame)
  const facts = show.sheets[figure.sheet(look)]!
  const pose = figure.poses[poseOf(show, figure, look, frame)]?.steps[0] ?? ''
  const spot = facts.frames[pose]?.[hold.spot]
  if (!own || !arm || !spot) return null
  const [x, y] = [arm.x + (spot[0] - facts.centerX) * arm.scale, arm.feet + (spot[1] - facts.baseline) * arm.scale]
  return { unit: hold.unit, staging: { dx: Math.round(x - (own.body.x + own.body.w / 2)), dy: Math.round(y - (own.body.y + own.body.h * BELOW)) } }
}
