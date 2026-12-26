import { lull } from './axolullaby.ts'
import { harrow } from './harrowhull.ts'
import { shared } from './shared.ts'

export const sleepers = { ...shared, ...harrow, ...lull }
