import type { CommandId } from '@hollowtide/contracts'
import { SLEEPER_SKETCHES } from '../../../boss/sketches'
import { ORDERS } from './captain'
import { DREAM_SKILLS } from './dreams'
import { LAND } from './land'
import { NIGHT_SKILLS } from './night'
import type { Sketch } from './shared'
import { SHORE } from './shore'

export const SKETCHES: Record<string, Sketch> = { ...SHORE, ...LAND, ...NIGHT_SKILLS, ...DREAM_SKILLS, ...SLEEPER_SKETCHES }
const isOrder = (id: string): id is CommandId => id in ORDERS
export const sketchOf = (id: string): Sketch | undefined => SKETCHES[id] ?? (isOrder(id) ? ORDERS[id] : undefined)
