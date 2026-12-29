import type { PlaceId } from '@hollowtide/contracts'
import { clamp, type Spot } from '../../../stage/canvas'
import { SEAT } from './layout'
import type { Parting } from './partings'
import { HOLLOW, STILL, type Body } from './ways'

export interface Trip {
  parting: Parting
  // Where it stood, and how far it is until nobody sees it any more
  from: number
  away: number
  climb: number
}

// Where guests come from and where they go
export interface Door {
  place: PlaceId
  // Where it waits, from the ground in front
  at: Spot
  // Something stands before whoever is inside
  covered: boolean
  // What can be seen of it before it comes out
  outline?: Body
  // It makes room for somebody new, share runs from 0 to 1
  slips: (share: number) => Body
  // It goes for good
  leaves: (way: number, trip: Trip) => Body
}

const { sin, PI, round } = Math
const HOPS = 26

export const REEDS: Door = {
  place: 'glade',
  at: HOLLOW,
  covered: true,
  outline: { ...STILL, x: HOLLOW[0], y: HOLLOW[1], frame: 0, dark: 1, wide: 0.94, tall: 0.94 },
  slips(share) {
    const [x, y] = SEAT
    return { ...STILL, x: x + (HOLLOW[0] - x) * share, y: y + (HOLLOW[1] - y) * share, lift: sin(share * PI) * 18, dark: clamp(share * 1.4), show: share < 0.96 }
  },
  leaves(way, { parting: { to, hops = 0 }, from, away, climb }) {
    const lift = hops ? Math.abs(sin(way * hops * PI)) * HOPS : 0
    if (to !== 'hollow') return { ...STILL, x: from + (to === 'right' ? 1 : -1) * way * away, y: round(SEAT[1] - climb * way), dark: 0, lift }
    return { ...STILL, x: from + (HOLLOW[0] - from) * way, y: round(SEAT[1] + (HOLLOW[1] - SEAT[1]) * way), dark: clamp(way * 1.3), lift: hops ? lift : sin(way * PI) * 14 }
  },
}
