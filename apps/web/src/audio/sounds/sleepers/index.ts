import { lull } from './axolullaby.ts'
import { furnace } from './fugurnace.ts'
import { harrow } from './harrowhull.ts'
import { horo } from './horologgerhead.ts'
import { shared } from './shared.ts'
import { tempest } from './tempesteel.ts'

export const sleepers = { ...shared, ...harrow, ...lull, ...tempest, ...furnace, ...horo }
