import { clamp, during, glide } from '../../../../stage/canvas'
import type { Door } from '../door'
import { SEAT } from '../layout'
import { STILL } from '../ways'

const { sin, PI, round, min } = Math
// Rows of a body that is all the way under
export const UNDER = 94
// Up to the neck, and up to the eyes
const NECK = 44
const SHY = 30
const EDGE = 74
const HOPS = 16

// Out of the water, and back into it
export const WATER: Door = {
  place: 'stair',
  // Whoever is shy still looks up from the water before the stone
  at: [-34, 84],
  covered: false,
  slips: (share) => ({ ...STILL, x: SEAT[0], y: SEAT[1], sink: glide(clamp(share)) * UNDER, show: share < 0.96 }),
  leaves(way, { parting: { to, hops = 0 }, from, away }) {
    const side = to === 'right' ? 1 : -1
    const reach = min(EDGE, away * 0.7)
    // To the edge of the stone, a jump, then swimming
    const walk = during(way, 0, 0.26)
    const jump = during(way, 0.26, 0.36)
    const swim = during(way, 0.36, 1)
    const x = from + side * (walk * reach * 0.6 + jump * reach * 0.4 + glide(swim) * (to === 'hollow' ? 18 : away * 0.4))
    const lift = jump > 0 && jump < 1 ? sin(jump * PI) * HOPS : hops ? Math.abs(sin(walk * hops * PI)) * HOPS * 0.7 * (walk < 1 ? 1 : 0) : 0
    const wet = during(way, 0.33, 0.38)
    const gone = during(way, to === 'hollow' ? 0.62 : 0.6, 0.86)
    const low = to === 'hollow' ? SHY : NECK
    return { ...STILL, x: round(x), y: SEAT[1] + round(6 * jump), lift, sink: wet * low + glide(gone) * (UNDER - low), show: gone < 1 }
  },
}
