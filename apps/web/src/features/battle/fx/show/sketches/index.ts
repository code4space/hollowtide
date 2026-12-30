import type { CommandId } from '@hollowtide/contracts'
import { SLEEPER_SKETCHES } from '../../../boss/sketches'
import { REED_SKILLS, STAIR_SKILLS } from './arrivals-1'
import { POUCH_SKILLS, SONG_SKILLS, WIRE_SKILLS } from './arrivals-2'
import { ORDERS } from './captain'
import { DREAM_SKILLS } from './dreams'
import { LAND } from './land'
import { LATER } from './later'
import { NIGHT_SKILLS } from './night'
import type { Sketch } from './shared'
import { SHORE } from './shore'
import { LAND_SIGNATURES, SHORE_SIGNATURES, SPARK_SIGNATURES } from './signatures'
import { NIGHT_SIGNATURES, STONE_SIGNATURES } from './signatures-2'

export const SKETCHES: Record<string, Sketch> = {
  ...SHORE, ...LAND, ...NIGHT_SKILLS, ...DREAM_SKILLS, ...SLEEPER_SKETCHES, ...LATER,
  ...REED_SKILLS, ...STAIR_SKILLS, ...WIRE_SKILLS, ...SONG_SKILLS, ...POUCH_SKILLS,
  ...SHORE_SIGNATURES, ...LAND_SIGNATURES, ...SPARK_SIGNATURES, ...NIGHT_SIGNATURES, ...STONE_SIGNATURES,
}
const isOrder = (id: string): id is CommandId => id in ORDERS
export const sketchOf = (id: string): Sketch | undefined => SKETCHES[id] ?? (isOrder(id) ? ORDERS[id] : undefined)
