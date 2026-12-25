import { LAND } from './land'
import { NIGHT_SKILLS } from './night'
import type { Sketch } from './shared'
import { SHORE } from './shore'

export const SKETCHES: Record<string, Sketch> = { ...SHORE, ...LAND, ...NIGHT_SKILLS }
