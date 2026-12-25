import { prefersReducedMotion } from '../../../lib/motion'
import { lengthOf } from '../path'
import type { Point } from './geometry'

const PACE = { perPixel: 14, least: 420, most: 1000 }
// Next in line sets off a little later
export const LAG = 90

const walkTime = (path: readonly Point[]) => Math.min(PACE.most, Math.max(PACE.least, lengthOf(path) * PACE.perPixel))
export const legTime = walkTime

// How long the party needs, nothing where nothing moves
export const arrivalTime = (path: readonly Point[] | null, party: number) =>
  !path || prefersReducedMotion() || typeof Element.prototype.animate !== 'function' ? 0 : walkTime(path) + LAG * Math.max(0, party - 1)
