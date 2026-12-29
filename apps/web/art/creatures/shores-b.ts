import type { Creature } from '../kit/rig.ts'
import { CAMELOPARDS } from './shores-b/camelopards.ts'
import { EGRETS } from './shores-b/egretful.ts'
import { GATORS } from './shores-b/gators.ts'
import { SCORPIONS } from './shores-b/scorpions.ts'

export const SHORES_B: Creature[] = [...GATORS, ...SCORPIONS, ...EGRETS, ...CAMELOPARDS]
