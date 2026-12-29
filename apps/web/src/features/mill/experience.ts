import type { Book, CreatureView } from '@hollowtide/contracts'

// The same curve as apps/api/src/engine/stats.ts, only to show what is coming
export const expToNext = (level: number) => Math.round(30 + 10 * level + 0.6 * level * level)

type Learner = Pick<CreatureView, 'level' | 'exp' | 'levelCap' | 'mastery'>
export interface Lesson { level: number; exp: number; gained: number; capped: boolean }

const QUICK_STUDY = { rank: 4, pace: 1.25 }
export const paceOf = ({ mastery }: Pick<Learner, 'mastery'>) => (mastery.rank >= QUICK_STUDY.rank ? QUICK_STUDY.pace : 1)

export const topOf = ({ levelCap }: Pick<Learner, 'levelCap'>, ceiling: number) => Math.min(ceiling, levelCap)

// What is left until nobody could teach it more
export function roomFor(learner: Learner, ceiling: number): number {
  let room = -learner.exp
  for (let level = learner.level; level < topOf(learner, ceiling); level++) room += expToNext(level)
  return Math.max(0, room)
}

export function learn(learner: Learner, ceiling: number, offered: number): Lesson {
  const room = roomFor(learner, ceiling)
  const gained = Math.min(room, Math.round(offered))
  return { ...standAt(totalOf(learner) + gained), gained, capped: offered > room }
}

// Only whole books, and only the thinnest may run a little over
export function copiesThatHelp(book: Book, worth: number, room: number): number {
  return book === 'notes' ? Math.ceil(room / worth) : Math.floor(room / worth)
}

export function totalOf({ level, exp }: Pick<Learner, 'level' | 'exp'>): number {
  let total = exp
  for (let at = 1; at < level; at++) total += expToNext(at)
  return total
}
export function standAt(total: number): { level: number; exp: number } {
  let [level, exp] = [1, total]
  while (exp >= expToNext(level)) exp -= expToNext(level++)
  return { level, exp }
}
