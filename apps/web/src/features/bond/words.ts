import type { AffinityRank, BondGiftKind, CareAct, NatureId, Tastes } from '@hollowtide/contracts'
import { RESOURCE_NAMES } from '../../lib/game'

export const DOING: Record<CareAct, string> = {
  pet: 'being petted', feed: 'a good meal', play: 'playing', talk: 'a long talk', rest: 'resting together', gift: 'presents', practise: 'practising',
}

const WANTS: Record<CareAct, string> = {
  pet: 'a pat', feed: 'a snack', play: 'a game', talk: 'a talk', rest: 'a nap', gift: 'a present', practise: 'some practice',
}

const list = (parts: readonly string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)
export const wantsText = (acts: readonly CareAct[]) => `Would like ${list(acts.map((act) => WANTS[act]))}`

// What a locked gift may give away
export const GIFT_HINTS: Record<BondGiftKind, string> = {
  taste: 'what it likes to eat', talk: 'more to say to you', idle: 'a habit of its own', emote: 'a gesture you will know it by', accessory: 'something to wear',
  scene: 'a scene for two', greeting: 'its own hello', voice: 'a second voice', errand: 'something to ask of you', skin: 'another coat', lore: 'the last page in the Almanac', frame: 'a gold frame',
}

export const CHANGES: Record<AffinityRank, string> = {
  0: 'It is still deciding about you.',
  1: 'It no longer measures the distance between you.',
  2: 'It comes when you arrive, and pretends it was going that way.',
  3: 'It falls asleep with its back to you. It knows no higher compliment.',
  4: 'It looks for you first now, in every room and every fight.',
  5: 'There is nothing left to prove. Where you go, it goes.',
}

export const NATURE_LINES: Record<NatureId, string> = {
  playful: 'Everything is a game, and it has already started.',
  shy: 'It watches from the edge first. Give it time.',
  curious: 'It has already looked in your bag.',
  sleepy: 'It moves when there is a reason. There is rarely a reason.',
  mischievous: 'Something of yours is missing. It knows where that is.',
  protective: 'It has checked the door. Twice.',
  affectionate: 'It has decided about you. This cannot be appealed.',
}

export const HONEST = 'Affinity never makes it stronger and never goes down. Miss a day and nothing is lost.'

export function hintOf(kinds: readonly BondGiftKind[]) {
  const text = list(kinds.map((kind) => GIFT_HINTS[kind]))
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
}

export type Taste = keyof Tastes
export const TASTE_NAMES: Record<Taste, string> = {
  food: 'Favourite food', gift: 'Favourite present', loves: 'Loves', dislikes: 'Could do without', home: 'Home',
}
export function tasteText(tastes: Tastes, taste: Taste): string | null {
  if (taste === 'home') return tastes.home
  if (taste === 'food' || taste === 'gift') return tastes[taste] && RESOURCE_NAMES[tastes[taste]]
  const act = tastes[taste]
  return act && DOING[act]
}

const LESSONS: Record<Taste, (value: string) => string> = {
  food: (value) => `Now you know: its favourite food is ${value}.`,
  gift: (value) => `Now you know: its favourite present is ${value}.`,
  loves: (value) => `Now you know: nothing beats ${value}.`,
  dislikes: (value) => `Now you know: it could do without ${value}.`,
  home: (value) => `Now you know: its home is ${value}.`,
}
export const lessonText = (tastes: Tastes, taste: Taste) => LESSONS[taste](tasteText(tastes, taste) ?? 'a secret')
