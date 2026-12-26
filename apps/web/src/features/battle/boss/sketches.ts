import type { Sketch } from '../fx/show/sketches/shared'
import { LULL_SKETCHES } from './axolullaby/sketches'
import { FURNACE_SKETCHES } from './fugurnace/sketches'
import { HARROW_SKETCHES } from './harrowhull/sketches'
import { TEMPEST_SKETCHES } from './tempesteel/sketches'

// Pictures for the moves of every Sleeper and its parts
export const SLEEPER_SKETCHES: Record<string, Sketch> = { ...HARROW_SKETCHES, ...LULL_SKETCHES, ...TEMPEST_SKETCHES, ...FURNACE_SKETCHES }
