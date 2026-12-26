import type { DeepView, Depth, DepthView, RestlessView, SleeperId, SleeperView } from '@hollowtide/contracts'

// Out of reach, never beaten, put to sleep, or turning over this week
export type Mood = 'locked' | 'awake' | 'restless' | 'asleep'
export type Dive = Depth | 'restless'

export const restlessHere = ({ restless }: DeepView, id: SleeperId): RestlessView | null => (restless?.sleeperId === id ? restless : null)

export function moodOf({ id, open, wins }: SleeperView, restless: RestlessView | null): Mood {
  if (!open) return 'locked'
  if (restless?.sleeperId === id && !restless.done) return 'restless'
  return wins ? 'asleep' : 'awake'
}

// Where it goes on, or the deepest there is
export const goalOf = ({ depths }: SleeperView): DepthView => depths.find(({ state }) => state === 'open') ?? depths.findLast(({ state }) => state === 'beaten') ?? depths[0]!
export const isWon = ({ depths }: SleeperView) => depths.every(({ state }) => state === 'beaten')
export const known = ({ notes }: SleeperView) => notes.filter(({ text }) => text !== null).length
export const daring = ({ feats }: SleeperView) => feats.filter(({ done }) => done).length

export const placeOf = (id: SleeperId) => `/deep/${id}`
export const diveTo = (id: SleeperId, dive: Dive) => `${placeOf(id)}?team=${dive}`
export const backTo = (id: SleeperId) => `/deep#${id}`

// Only what may be dived to right now
export function diveFrom(wanted: string | null, sleeper: SleeperView, restless: RestlessView | null): Dive | null {
  if (wanted === null || !sleeper.open) return null
  if (wanted === 'restless' && restless) return 'restless'
  return sleeper.depths.find(({ depth, state }) => String(depth) === wanted && state !== 'locked')?.depth ?? goalOf(sleeper).depth
}
