import type { UltimateScene } from '../scene'
import { CLOSING_TIME } from './arrivals-closing'
import { ORRERY_ARRIVALS } from './arrivals-orrery'
import { REED_ARRIVALS } from './arrivals-reed'
import { STAIR_ARRIVALS } from './arrivals-stair'
import { YOUNG_ARRIVALS } from './arrivals-young'

export const ARRIVALS: Record<string, UltimateScene> = { ...REED_ARRIVALS, ...STAIR_ARRIVALS, ...ORRERY_ARRIVALS, ...YOUNG_ARRIVALS, ...CLOSING_TIME }
