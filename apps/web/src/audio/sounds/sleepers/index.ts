import { harrow } from './harrowhull.ts'
import { horo } from './horologgerhead.ts'
import { shared } from './shared.ts'

export const sleepers = { ...shared, ...harrow, ...horo }
