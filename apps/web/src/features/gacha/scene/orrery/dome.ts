import { clamp, during, glide } from '../../../../stage/canvas'
import type { Door, Trip } from '../door'
import { SEAT } from '../layout'
import { STILL, type Body } from '../ways'

const { sin, PI, round, min, abs } = Math
const HOP = 26
// Shares of the way: to the cloud, up onto it, and off
const [WALKS, JUMPS] = [0.3, 0.42]
const REACH = { least: 44, most: 74 }
// From where it jumps, as a share of the way to the cloud
const TAKES_OFF = 0.62
// How high it floats beside the floor, and where it goes
const [FLOATS, CLIMBS] = [12, 46]
// In the great bowl, with only the eyes over its rim
export const HIDES = [-80, 34] as const

export interface Cloud { x: number; lift: number; show: number }
const edgeOf = (away: number) => clamp(away * 0.42, REACH.least, REACH.most)

// A small cloud comes for whoever leaves, and sails off with it
export function cloudAt(way: number, side: number, away: number): Cloud {
  const edge = edgeOf(away)
  const comes = glide(during(way, 0, WALKS))
  const sails = during(way, JUMPS, 1) ** 1.5
  const dips = way > JUMPS ? sin(min(1, (way - JUMPS) / 0.12) * PI) * 4 : 0
  return { x: side * (edge + (1 - comes) * (away - edge) + sails * (away - edge + 40)), lift: FLOATS + (1 - comes) * 20 + sails * CLIMBS + sin(way * 21) * 1.5 - dips, show: during(way, 0, 0.08) }
}

function sails(way: number, side: number, { from, away, parting: { hops = 0 } }: Trip): Body {
  const cloud = cloudAt(way, side, away)
  const start = side * edgeOf(away) * TAKES_OFF
  if (way < WALKS) return { ...STILL, x: from + (start - from) * (way / WALKS), y: SEAT[1], lift: hops ? abs(sin((way / WALKS) * 2 * PI)) * HOP * 0.6 : 0 }
  const jump = during(way, WALKS, JUMPS)
  if (jump < 1) return { ...STILL, x: start + (cloud.x - start) * jump, y: SEAT[1], lift: sin(jump * PI) * HOP + cloud.lift * jump }
  return { ...STILL, x: round(cloud.x), y: SEAT[1], lift: cloud.lift, afloat: true, lean: side * -0.03 }
}

// The way in is from above, the way out is over the edge
export class Dome implements Door {
  readonly place = 'orrery'
  readonly at = HIDES
  readonly covered = false
  // Under whoever is leaving right now
  ferry: Cloud | null = null

  // The wind takes it along
  slips(share: number): Body {
    const up = glide(clamp(share))
    return { ...STILL, x: SEAT[0] + up * 70, y: SEAT[1], lift: up * up * 150, lean: up * 0.3, afloat: share > 0.2, show: share < 0.96 }
  }
  leaves(way: number, trip: Trip): Body {
    const { parting: { to }, from, away } = trip
    if (to !== 'hollow') {
      const side = to === 'right' ? 1 : -1
      this.ferry = cloudAt(way, side, away)
      return sails(way, side, trip)
    }
    return { ...STILL, x: from + (HIDES[0] - from) * way, y: round(SEAT[1] + 14 * way), lift: abs(sin(way * 2 * PI)) * (12 + way * 16), sink: during(way, 0.86, 0.96) * 60, dark: during(way, 0.8, 0.96) }
  }
}
