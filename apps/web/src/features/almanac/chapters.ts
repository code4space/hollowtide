import type { AlmanacChapterId, AlmanacEntry } from '@hollowtide/contracts'
import { elementIcon, nodeIcon, uiIcon } from '../../lib/art'

export interface Chapter { id: AlmanacChapterId; name: string; place: string; line: string }

export const CHAPTERS: readonly Chapter[] = [
  { id: 'tide', name: 'Tide', place: 'The Glass Tidepools', line: 'Whatever the sea left behind when it stopped, still waiting politely for it to come back.' },
  { id: 'ember', name: 'Ember', place: 'Furnace Row', line: 'Warm hands, short tempers. Keep this chapter away from the curtains.' },
  { id: 'bloom', name: 'Bloom', place: 'The Drowned Orchard', line: 'Things that grow on people. Sometimes within the same afternoon.' },
  { id: 'gale', name: 'Gale', place: 'The Kite Field', line: 'Hold on to your hat, your lunch, and the string.' },
  { id: 'stone', name: 'Stone', place: 'The Gateway Cut', line: 'They were here first. They will mention it, slowly.' },
  { id: 'spark', name: 'Spark', place: 'The Lightning Mast', line: 'Written in a hurry, by someone whose hair was standing up.' },
  { id: 'frost', name: 'Frost', place: 'The Frost Shelf', line: 'Good manners, cold paws. Please wipe your feet before reading on.' },
  { id: 'venom', name: 'Venom', place: 'The Croaking Shallows', line: 'Most of them are lovely. None of them are lunch.' },
  { id: 'gloom', name: 'Gloom', place: 'The Upright Fleet', line: 'Best read with a lamp on, and with somebody else in the room.' },
  { id: 'lumen', name: 'Lumen', place: 'The Moon Terraces', line: 'For the ones who leave a light on, and the ones who come home by it.' },
  { id: 'warden', name: 'Wardens', place: 'Before the Held Tide', line: 'Five great beasts, one for each island. They are not for befriending. They are for remembering.' },
  { id: 'sleeper', name: 'Sleepers', place: 'Under the islands', line: 'What each Warden was watching over. Read these pages quietly.' },
]

const isChapter = (id: string): id is AlmanacChapterId => CHAPTERS.some((chapter) => chapter.id === id)
export const chapterOf = (id: AlmanacChapterId) => CHAPTERS.find((chapter) => chapter.id === id)!
export const chapterIcon = (id: AlmanacChapterId) => (id === 'warden' ? nodeIcon('warden') : id === 'sleeper' ? uiIcon('sleep') : elementIcon(id))

// The four steps of knowledge
export const STEPS = ['Sighted', 'Befriended', 'Trusted', 'Kindred'] as const

// Forms nobody draws have no place until they are known
export const isHidden = ({ source, state }: AlmanacEntry) => source === 'branch' && state === 'unknown'
export const isKindred = ({ knowledge }: AlmanacEntry) => knowledge === 4
// Nobody befriends these, knowing them better colours them
export const isBeast = (chapter: AlmanacChapterId) => chapter === 'warden' || chapter === 'sleeper'
export const isInColour = ({ state, chapter, knowledge }: AlmanacEntry) => state === 'befriended' || (isBeast(chapter) && knowledge > 1)

export interface Family { id: number; members: AlmanacEntry[]; torn: AlmanacEntry | null }

export function familiesOf(entries: readonly AlmanacEntry[], chapter: AlmanacChapterId): Family[] {
  const families = new Map<number, AlmanacEntry[]>()
  for (const entry of entries) if (entry.chapter === chapter) families.set(entry.family, [...(families.get(entry.family) ?? []), entry])
  return [...families].map(([id, all]) => {
    const heardOf = all.some(({ state }) => state !== 'unknown')
    return { id, members: all.filter((entry) => !isHidden(entry)), torn: (heardOf && all.find(isHidden)) || null }
  })
}

export function countsOf(entries: readonly AlmanacEntry[], chapter: AlmanacChapterId) {
  const all = entries.filter((entry) => entry.chapter === chapter)
  const befriended = all.filter(({ state }) => state === 'befriended').length
  const met = all.filter(({ state }) => state !== 'unknown').length
  const done = isBeast(chapter) ? met : befriended
  return { befriended, met, total: all.filter((entry) => !isHidden(entry)).length, complete: all.length > 0 && done === all.length }
}

// The pages beside this one, without those that have no place
export function besides(entries: readonly AlmanacEntry[], id: number) {
  const pages = entries.filter((entry) => entry.id === id || !isHidden(entry))
  const at = pages.findIndex((entry) => entry.id === id)
  return { previous: pages[at - 1]?.id ?? null, following: pages[at + 1]?.id ?? null }
}

export const isHeardOf = (entries: readonly AlmanacEntry[], id: number) => {
  const own = entries.find((entry) => entry.id === id)
  return !own || !isHidden(own) || entries.some(({ family, state }) => family === own.family && state !== 'unknown')
}

// What lies open: one of the spreads, in the order of the ribbons
export type SpreadId = 'contents' | 'index' | AlmanacChapterId
export const SPREADS: readonly SpreadId[] = ['contents', 'index', ...CHAPTERS.map(({ id }) => id)]
export const spreadOf = (page: string | null): SpreadId => (page === 'index' || (page && isChapter(page)) ? page : 'contents')
export const linkTo = (spread: SpreadId) => (spread === 'contents' ? '/almanac' : `/almanac?page=${spread}`)

export function neighbour(spread: SpreadId, step: 1 | -1): SpreadId {
  return SPREADS[(SPREADS.indexOf(spread) + step + SPREADS.length) % SPREADS.length]!
}
