import type { EncounterView, Meeting, NatureId } from '@hollowtide/contracts'

export const MEETING_WORDS: Record<Meeting, string> = { new: 'New kind', known: 'Met before', crew: 'In your crew' }
// What another one would mean
export const MEETING_NOTES: Record<Meeting, string> = {
  new: 'Never met before.',
  known: 'You have met before. None of them stayed yet.',
  crew: 'You have one. A second brings a star or shards.',
}

export const GROWN_SEAL = 'Came grown'
export const grownWords = (name: string, level: number) => `${name} grew up without anybody watching, and came all the same. It is level ${level} already.`

const triesOf = ({ attempts, refusals }: Pick<EncounterView, 'attempts' | 'refusals'>) => Math.max(1, attempts - refusals)
export function triesLeft(guest: Pick<EncounterView, 'attempts' | 'refusals'>): string {
  const left = triesOf(guest)
  return left === 1 ? 'Last try' : `${left} tries left`
}
export const isLastTry = (guest: Pick<EncounterView, 'attempts' | 'refusals'>) => triesOf(guest) === 1

// Its trust on the way from the first look to the best this bait can do
const TRUST = [[0.05, 'Wary'], [0.3, 'Curious'], [0.6, 'Warming up'], [0.95, 'Trusting you'], [Infinity, 'All yours']] as const
export const trustWord = (way: number): string => TRUST.find(([below]) => way < below)![1]

const PARTED: Record<NatureId, (name: string) => string> = {
  sleepy: (name) => `${name} yawned, gave you a nod, and went to look for a softer spot.`,
  shy: (name) => `${name} is back in the hollow. Two eyes are still looking at you.`,
  playful: (name) => `${name} bounced off, and stopped once to see if you were coming too.`,
  mischievous: (name) => `${name} left, and so did the bait. It does not take presents from just anybody.`,
  curious: (name) => `${name} heard something behind the reeds, and had to know. It will have a story for you.`,
  protective: (name) => `${name} bowed, as one does to somebody worthy, and went back to its post.`,
  affectionate: (name) => `${name} looked back twice. It nearly stayed.`,
}
const IMPRESSIONS: Record<NatureId, string> = {
  sleepy: 'It is already asleep on your coat.',
  shy: 'It stands behind your leg and looks out.',
  playful: 'It has your left glove, and would like you to notice.',
  mischievous: 'Something is missing from your pocket. It looks innocent.',
  curious: 'It has looked into both of your pockets.',
  protective: 'It has walked around you twice, and approves.',
  affectionate: 'It leans on you. It is heavier than it looks.',
}
export const firstImpression = (nature: NatureId | null) => IMPRESSIONS[nature ?? 'curious']

export const partedWords = (nature: NatureId | null, name: string) => PARTED[nature ?? 'curious'](name)
