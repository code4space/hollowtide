import type { Tier } from '@hollowtide/contracts'
import { during } from '../../../stage/canvas'
import { gradeOf, type Grade } from '../show/script'

// What the joining is about: a hop in the glade, a stage of its element, or a story of its own
export type Idea = 'hop' | 'element' | 'stars' | 'moon' | 'eyes'
const IDEAS: Record<Grade, Idea> = { 1: 'hop', 2: 'element', 3: 'element', 4: 'stars', 5: 'moon', 6: 'eyes' }

export interface JoinScript {
  tier: Tier
  grade: Grade
  idea: Idea
  // The glade is gone, it shows itself, its name comes, nothing new happens any more
  cut: number
  reveal: number
  plate: number
  end: number
}
type Times = Pick<JoinScript, 'cut' | 'reveal' | 'plate'>

const FRESH: Record<Grade, Times> = {
  1: { cut: 0, reveal: 0.3, plate: 0.85 }, 2: { cut: 0.36, reveal: 1.35, plate: 2.05 }, 3: { cut: 0.4, reveal: 2, plate: 3 },
  4: { cut: 0.5, reveal: 4.3, plate: 5.6 }, 5: { cut: 0.5, reveal: 5.4, plate: 6.8 }, 6: { cut: 0.6, reveal: 7.4, plate: 9.2 },
}
// Hundreds of these are played, so a known face is quick
const KNOWN: Record<Grade, Times> = {
  1: { cut: 0, reveal: 0.12, plate: 0.42 }, 2: { cut: 0.22, reveal: 0.62, plate: 0.98 }, 3: { cut: 0.3, reveal: 1.05, plate: 1.6 },
  4: { cut: 0.4, reveal: 3.1, plate: 4 }, 5: { cut: 0.4, reveal: 4, plate: 5.1 }, 6: { cut: 0.5, reveal: 5.8, plate: 7.2 },
}
const SETTLES = 2.6

export function joinScriptFor(tier: Tier, fresh: boolean): JoinScript {
  const grade = gradeOf(tier)
  const times = (fresh ? FRESH : KNOWN)[grade]
  return { tier, grade, idea: IDEAS[grade], ...times, end: times.plate + SETTLES }
}
// How much of the story has been told when it shows itself
export const toldOf = ({ cut, reveal }: JoinScript, t: number) => during(t, cut, reveal)
// The moment of a share of the story
export const momentOf = ({ cut, reveal }: JoinScript, share: number) => cut + (reveal - cut) * share

// The stars of the constellation find their places in turn
export const STARS = { from: 0.1, to: 0.62, lines: 0.72, filled: 0.9 } as const
export const starAt = (index: number, count: number) => STARS.from + ((STARS.to - STARS.from) * index) / Math.max(1, count - 1)
export const STAR_COUNT = 11

// The moon rises, somebody walks before it, and it breaks
export const MOON = { risen: 0.34, enters: 0.36, stands: 0.62, cracks: 0.76 } as const
export const CRACKS = [0.76, 0.84, 0.91] as const

// Eyes open, blink, and with every beat of the heart you see a little more
export const EYES = { open: 0.17, blink: 0.32 } as const
// Two beats before there is anything to see
export const BEATS = [0.03, 0.1] as const
export const PULLS = [0.5, 0.62, 0.74, 0.85] as const
