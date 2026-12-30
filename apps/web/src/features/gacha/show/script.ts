import type { Tier } from '@hollowtide/contracts'
import { during, glide } from '../../../stage/canvas'

// How much the world gives way to a guest
export type Grade = 1 | 2 | 3 | 4 | 5 | 6
const GRADES: Record<Tier, Grade> = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6 }
export const gradeOf = (tier: Tier): Grade => GRADES[tier]
const GREAT: Grade = 4

interface Pace {
  // From one colour of the spiral to the next
  step: number
  // The world answers, the shape stands there, it comes out
  turn: number; stand: number; way: number
  // From the landing to the name, and until the page is free again
  name: number; rest: number
}
// Nobody of this kind has been here before
const FRESH: Record<Grade, Pace> = {
  1: { step: 0.2, turn: 0.1, stand: 0.5, way: 0.5, name: 0.15, rest: 0.15 },
  2: { step: 0.18, turn: 0.16, stand: 0.6, way: 0.6, name: 0.2, rest: 0.2 },
  3: { step: 0.2, turn: 0.45, stand: 0.6, way: 0.8, name: 0.25, rest: 0.3 },
  4: { step: 0.21, turn: 0.9, stand: 0.75, way: 1, name: 0.4, rest: 0.5 },
  5: { step: 0.23, turn: 1.6, stand: 1, way: 1.8, name: 0.95, rest: 1.2 },
  6: { step: 0.25, turn: 4.2, stand: 0.6, way: 3.4, name: 1.35, rest: 1.8 },
}
const KNOWN: Record<Grade, Pace> = {
  1: { step: 0.1, turn: 0.04, stand: 0.12, way: 0.38, name: 0.1, rest: 0.05 },
  2: { step: 0.09, turn: 0.08, stand: 0.18, way: 0.44, name: 0.12, rest: 0.08 },
  3: { step: 0.1, turn: 0.25, stand: 0.3, way: 0.55, name: 0.2, rest: 0.2 },
  4: { step: 0.12, turn: 0.5, stand: 0.5, way: 0.8, name: 0.3, rest: 0.35 },
  5: { step: 0.13, turn: 0.9, stand: 0.7, way: 1.4, name: 0.7, rest: 0.8 },
  6: { step: 0.15, turn: 2.6, stand: 0.4, way: 2.95, name: 1, rest: 1.2 },
}
const SETTLES = 0.1
// Something out there is rare, and the glade knows it first
const HINTS: Record<Grade, number> = { 1: 0, 2: 0, 3: 0.9, 4: 1.3, 5: 1.7, 6: 1.9 }
const KNOWN_HINT = 0.55
// Somebody grown sends its reflection ahead, and nobody hurries it
const MIRROR = { fresh: 2.6, known: 1.6 } as const
const STRIDES = 1

// Shares of the turn in which the wave takes its one breath
export const BREATH = { dark: 0.24, lift: 0.3, drop: 0.62, rings: 0.72 } as const

export interface Caller { tier: Tier; fresh: boolean; grown?: boolean }
export interface Entrance { grade: Grade; shape: number; leap: number; land: number }
export interface Script {
  tier: Tier
  grade: Grade
  // Until then only the glade behaves strangely
  hint: number
  // When the colour of each tier lights up
  climb: readonly number[]
  told: number
  turned: number
  // From then on somebody grown is seen in the water, until it comes
  mirror: number | null
  entrance: Entrance
  named: number
  end: number
}

// Lowest is the first tier that could have come at all
export function scriptFor({ tier, fresh, grown = false }: Caller, lowest: Tier = 1): Script {
  const grade = gradeOf(tier)
  const pace = (fresh ? FRESH : KNOWN)[grade]
  const first = Math.min(tier, lowest)
  const hint = HINTS[grade] * (fresh ? 1 : KNOWN_HINT)
  const climb = Array.from({ length: tier }, (_, i) => hint + Math.max(0, i + 1 - first) * pace.step)
  const told = climb.at(-1)! + SETTLES
  const turned = told + pace.turn
  const shape = turned + (grown ? MIRROR[fresh ? 'fresh' : 'known'] : 0)
  const leap = shape + pace.stand
  const land = leap + (grown ? Math.max(STRIDES, pace.way) : pace.way)
  const named = land + pace.name
  return { tier, grade, hint, climb, told, turned, mirror: grown ? turned : null, entrance: { grade, shape, leap, land }, named, end: named + pace.rest }
}

// The oldest theme opens with the landing, but never before the wave has let go
const OPENS = 4.34
export const themeAt = ({ told, turned, entrance }: Script) => Math.max(told + BREATH.drop * (turned - told), entrance.land - OPENS)

export interface ShowMoment {
  t: number
  // The colour the spiral shows by now
  reached: number
  // Seconds since it changed
  fresh: number
  turn: number
}
export function momentAt({ climb, told, turned }: Script, t: number): ShowMoment {
  const reached = climb.filter((at) => at <= t).length
  return { t, reached, fresh: reached ? t - climb[reached - 1]! : 9, turn: glide(during(t, told, turned)) }
}

// Seconds between two beats of the heart
const PULSE: Partial<Record<Grade, number>> = { 4: 0.62, 5: 0.78 }
export interface CloseUp { from: number; to: number; beats: readonly number[] }
// The view steps closer with every beat until somebody leaps out
export function closeUpOf({ grade, told, mirror, entrance }: Script): CloseUp | null {
  const pulse = PULSE[grade]
  if (!pulse) return null
  const leap = mirror ?? entrance.leap
  const count = Math.max(1, Math.ceil((leap - 0.25 - told - 0.35) / pulse))
  return { from: told, to: leap, beats: Array.from({ length: count }, (_, i) => told + 0.35 + i * pulse) }
}

export type Stage = 'climbing' | 'told' | 'landed' | 'named' | 'over'
export function stageAt({ told, entrance, named, end }: Script, t: number): Stage {
  if (t >= end) return 'over'
  if (t >= named) return 'named'
  if (t >= entrance.land) return 'landed'
  return t >= told ? 'told' : 'climbing'
}

// For the rare a first tap only leads to the entrance
export function skipFrom(script: Script, t: number): number {
  const { grade, mirror, entrance, end } = script
  const leap = entrance.leap - 0.1
  const doorstep = grade === 6 ? Math.min(leap, themeAt(script)) : leap
  return (grade >= GREAT || mirror !== null) && t < doorstep ? doorstep : end
}

// The greatest keep the page to themselves until the end
export const isGreatest = (grade: Grade) => grade >= 5
export const freeAt = ({ grade, named, end }: Script) => (isGreatest(grade) ? end : named)
