import type { UltimateScene } from '../scene'
import { ORRERY_ARRIVALS } from './arrivals-orrery'
import { REED_ARRIVALS } from './arrivals-reed'
import { STAIR_ARRIVALS } from './arrivals-stair'

export const ARRIVALS: Record<string, UltimateScene> = { ...REED_ARRIVALS, ...STAIR_ARRIVALS, ...ORRERY_ARRIVALS }
