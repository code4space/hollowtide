import { furnace } from './fugurnace.ts'
import { harrow } from './harrowhull.ts'
import { shared } from './shared.ts'

export const sleepers = { ...shared, ...harrow, ...furnace }
