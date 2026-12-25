import type { Tier } from '@hollowtide/contracts'
import { during, glide } from '../../../stage/canvas'

// How much the world gives way to a guest
export type Grade = 1 | 2 | 3 | 4 | 5 | 6
const GRADES: Record<Tier, Grade> = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6 }
export const gradeOf = (tier: Tier): Grade => GRADES[tier]
// These step out last, one by one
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
  1: { step: 0.2, turn: 0.1, stand: 0.3, way: 0.5, name: 0.15, rest: 0.15 },
  2: { step: 0.18, turn: 0.16, stand: 0.4, way: 0.6, name: 0.2, rest: 0.2 },
  3: { step: 0.2, turn: 0.45, stand: 0.5, way: 0.8, name: 0.25, rest: 0.3 },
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
// In a party the next one sets off before the last has landed
const APART = 0.3
const GLIMPSE = 0.08

// Shares of the turn in which the wave takes its one breath
export const BREATH = { dark: 0.24, lift: 0.3, drop: 0.62, rings: 0.72 } as const

export interface Caller { id: string; tier: Tier; fresh: boolean }
export interface Entrance { id: string; grade: Grade; shape: number; leap: number; land: number }
export interface Script {
  // The best of those who came
  tier: Tier
  grade: Grade
  // When the colour of each tier lights up
  climb: readonly number[]
  told: number
  turned: number
  entrances: readonly Entrance[]
  named: number
  end: number
}

export const paceOf = ({ tier, fresh }: Caller) => (fresh ? FRESH : KNOWN)[gradeOf(tier)]
// The common ones first, in the order they were drawn
export const inOrder = <T extends { tier: Tier }>(callers: readonly T[]) => [...callers].sort((a, b) => a.tier - b.tier)

function entrancesOf(callers: readonly Caller[], turned: number): Entrance[] {
  let free = turned
  return inOrder(callers).map((caller, i, all) => {
    const grade = gradeOf(caller.tier)
    const { stand, way } = paceOf(caller)
    const crowd = all.length > 1 && grade < GREAT
    const shape = free
    const leap = shape + (crowd && i ? GLIMPSE : stand)
    free = crowd ? leap + APART - GLIMPSE : leap + way
    return { id: caller.id, grade, shape, leap, land: leap + way }
  })
}

// Lowest is the first tier that could have come at all
export function scriptFor(callers: readonly Caller[], lowest: Tier = 1): Script {
  const best = inOrder(callers).at(-1)!
  const pace = paceOf(best)
  const first = Math.min(best.tier, lowest)
  const climb = Array.from({ length: best.tier }, (_, i) => Math.max(0, i + 1 - first) * pace.step)
  const told = climb.at(-1)! + SETTLES
  const turned = told + pace.turn
  const entrances = entrancesOf(callers, turned)
  const named = Math.max(...entrances.map(({ land }) => land)) + pace.name
  return { tier: best.tier, grade: gradeOf(best.tier), climb, told, turned, entrances, named, end: named + pace.rest }
}

// The oldest theme opens with the last landing, but never before the wave has let go
const OPENS = 4.34
export const themeAt = ({ told, turned, entrances }: Script) => Math.max(told + BREATH.drop * (turned - told), entrances.at(-1)!.land - OPENS)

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
export function closeUps({ told, entrances }: Script): CloseUp[] {
  return entrances.flatMap(({ grade, shape, leap }) => {
    const pulse = PULSE[grade]
    if (!pulse) return []
    const from = entrances.length > 1 ? shape : told
    const count = Math.max(1, Math.ceil((leap - 0.25 - from - 0.35) / pulse))
    return [{ from, to: leap, beats: Array.from({ length: count }, (_, i) => from + 0.35 + i * pulse) }]
  })
}

export type Stage = 'climbing' | 'told' | 'landed' | 'named' | 'over'
export function stageAt({ told, entrances, named, end }: Script, t: number): Stage {
  if (t >= end) return 'over'
  if (t >= named) return 'named'
  if (t >= entrances.at(-1)!.land) return 'landed'
  return t >= told ? 'told' : 'climbing'
}

// For the rare a first tap only leads to the entrance
export function skipFrom(script: Script, t: number): number {
  const { grade, entrances, end } = script
  const leap = entrances.at(-1)!.leap - 0.1
  const entrance = grade === 6 ? Math.min(leap, themeAt(script)) : leap
  return grade >= GREAT && t < entrance ? entrance : end
}

// The greatest keep the page to themselves until the end
export const isGreatest = (grade: Grade) => grade >= 5
export const freeAt = ({ grade, named, end }: Script) => (isGreatest(grade) ? end : named)
