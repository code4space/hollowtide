import type { Sketch } from '../fx/show/sketches/shared'
import { FURNACE_SKETCHES } from './fugurnace/sketches'
import { HARROW_SKETCHES } from './harrowhull/sketches'

// Pictures for the moves of every Sleeper and its parts
export const SLEEPER_SKETCHES: Record<string, Sketch> = { ...HARROW_SKETCHES, ...FURNACE_SKETCHES }
