import type { SpeciesView } from '@hollowtide/contracts'
import { during, ease } from './timeline'

const GREAT_TIER = 6
export const isGreat = ({ tier }: Pick<SpeciesView, 'tier'>) => tier >= GREAT_TIER

// Seconds before the rite itself begins
export const PROLOGUE = { glide: 0.9, rise: 1.4, stand: 2.4, walk: 2.8, end: 4.5 } as const
// One still picture is enough for calm eyes
export const CALM_PROLOGUE = 1.6

export interface Meeting {
  t: number
  // How far the reflection has slipped away below, and stood up out of the water
  glide: number
  rise: number
  // Where the two are, from -1 to 1
  own: number
  other: number
  walking: boolean
  // Both look at each other, and turn round once they have passed
  passed: boolean
  // 1 where they are inside each other
  within: number
}

// Through each other, out again, and back into one
const WAY = 1.5
export function meetingAt(t: number): Meeting {
  const { glide, rise, stand, walk, end } = PROLOGUE
  const way = during(t, walk, end) * WAY
  const own = -Math.cos(Math.PI * way)
  return {
    t, own, other: -own,
    glide: ease(during(t, glide, rise + 0.1)), rise: ease(during(t, rise, stand)),
    walking: t > walk && t < end, passed: way > 1,
    within: way > 0 ? Math.max(0, 1 - Math.abs(own) * 3) : 0,
  }
}
export const FACE_TO_FACE = meetingAt((PROLOGUE.stand + PROLOGUE.walk) / 2)

export const prologueOf = (species: Pick<SpeciesView, 'tier'>, calm: boolean) => (!isGreat(species) ? 0 : calm ? CALM_PROLOGUE : PROLOGUE.end)
