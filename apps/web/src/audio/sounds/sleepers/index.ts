import { harrow } from './harrowhull.ts'
import { shared } from './shared.ts'
import { tempest } from './tempesteel.ts'

export const sleepers = { ...shared, ...harrow, ...tempest }
