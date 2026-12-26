import type { Sketch } from '../fx/show/sketches/shared'
import { HARROW_SKETCHES } from './harrowhull/sketches'
import { HORO_SKETCHES } from './horologgerhead/sketches'

// Pictures for the moves of every Sleeper and its parts
export const SLEEPER_SKETCHES: Record<string, Sketch> = { ...HARROW_SKETCHES, ...HORO_SKETCHES }
