import { DREAMS } from './dreams.ts'
import type { Prop } from './kit.ts'
import { LAND } from './land.ts'
import { NIGHT } from './night.ts'
import { ORRERY } from './orrery.ts'
import { REED } from './reed.ts'
import { REFERENCE } from './reference.ts'
import { SHORE } from './shore.ts'
import { STAIR } from './stair.ts'

export const PROPS: Prop[] = [...REFERENCE, ...SHORE, ...LAND, ...NIGHT, ...DREAMS, ...REED, ...STAIR, ...ORRERY]
