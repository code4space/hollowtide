import type { EncounterView, Meeting, NatureId, Tier } from '@hollowtide/contracts'

export const RARITY: Record<Tier, string> = { 1: 'Common', 2: 'Regular', 3: 'Uncommon', 4: 'Unusual', 5: 'Scarce', 6: 'Rare', 7: 'Legendary', 8: 'Ancient' }

export const MEETING_WORDS: Record<Meeting, string> = { new: 'New kind', known: 'Met before', crew: 'In your crew' }
// What another one would mean
export const MEETING_NOTES: Record<Meeting, string> = {
  new: 'Never met before.',
  known: 'You have met before. None of them stayed yet.',
  crew: 'You have one. A second brings a star or shards.',
}

const triesOf = ({ attempts, refusals }: Pick<EncounterView, 'attempts' | 'refusals'>) => Math.max(1, attempts - refusals)
export function triesLeft(guest: Pick<EncounterView, 'attempts' | 'refusals'>): string {
  const left = triesOf(guest)
  return left === 1 ? 'Last try' : `${left} tries left`
}
export const isLastTry = (guest: Pick<EncounterView, 'attempts' | 'refusals'>) => triesOf(guest) === 1

const PARTED: Record<NatureId, (name: string) => string> = {
  sleepy: (name) => `${name} yawned, stood up, and went to bed somewhere else.`,
  shy: (name) => `${name} is back in the hollow. The reeds are holding very still.`,
  playful: (name) => `${name} bounced off. It thinks you are still playing.`,
  mischievous: (name) => `${name} left, and so did the bait.`,
  curious: (name) => `${name} heard something interesting. It was not you.`,
  protective: (name) => `${name} nodded, as one does to a worthy opponent, and left.`,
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
