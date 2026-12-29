import type { DeepView, GuideView, MillView, PlayerView } from '@hollowtide/contracts'
import type { Place } from '../../lib/art'
import { strangers } from '../deep/sleepers'

export interface Destination {
  place: Place
  to: string
  label: string
  note: string
  testId: string
  // New until the first visit
  state: 'open' | 'new' | 'locked'
  // Its news has been told, the porthole may open
  told?: boolean
  // What has to be done first
  opensWith?: string
  badge?: { count: number; label: string }
}
export interface Mooring { name: string; places: Destination[] }

interface Harbour { callers?: number; deep?: DeepView; mill?: MillView; visited?: readonly string[]; seen?: readonly string[]; locks?: GuideView['locks'] }
type Sight = Omit<Destination, 'state' | 'told' | 'opensWith'>

const NOTHING_DONE = 'Follow the guide a little further'

function millNote(mill: MillView | undefined, done: number): string {
  if (done) return 'Work is done'
  return mill?.workers.length ? `${mill.workers.length} at work` : 'Nobody at work'
}

export function destinationsFor(player: PlayerView, { callers = 0, deep, mill, visited, seen, locks = [] }: Harbour = {}): Mooring[] {
  const { balances, towerBest, creatureCount, goalsReady, journey } = player

  const awake = deep ? strangers(deep).length : 0
  const done = mill?.workers.filter(({ ready }) => ready).length ?? 0

  function berth(sight: Sight): Destination {
    if (journey.open.includes(sight.place)) return { ...sight, state: visited && !visited.includes(sight.place) ? 'new' : 'open', told: !seen || seen.includes(sight.place) }
    const opensWith = locks.find(({ feature }) => feature === sight.place)?.opensWith ?? NOTHING_DONE
    return { ...sight, state: 'locked', opensWith, note: opensWith === journey.step?.task ? 'Opens next' : 'Opens later', badge: undefined }
  }

  const moorings: { name: string; places: Sight[] }[] = [
    {
      name: 'Go out',
      places: [
        { place: 'adventure', to: '/adventure', label: 'Adventure', note: 'Sail the isles', testId: 'hub-adventure' },
        { place: 'arena', to: '/prepare', label: 'Arena', note: 'Practice fights', testId: 'hub-battle' },
        { place: 'tower', to: '/tower', label: 'Tower', note: towerBest ? `Best floor ${towerBest}` : 'Not climbed yet', testId: 'hub-tower' },
        {
          place: 'deep', to: '/deep', label: 'Undertow', testId: 'hub-deep',
          note: awake ? 'Somebody woke up' : deep?.restless?.done === false ? 'One cannot sleep' : 'Bosses below', badge: { count: awake, label: 'awake, and you have not met' },
        },
        {
          place: 'duels', to: '/duel', label: 'Duels', testId: 'hub-duel',
          note: callers ? 'Someone calls' : 'Rivals, friends', badge: { count: callers, label: 'waiting for you' },
        },
      ],
    },
    {
      name: 'Crew',
      places: [
        { place: 'encounter', to: '/encounter', label: 'Encounter', note: `${balances.draw} searches ready`, testId: 'hub-encounter' },
        { place: 'collection', to: '/collection', label: 'Collection', note: `${creatureCount} caught`, testId: 'hub-collection' },
        { place: 'almanac', to: '/almanac', label: 'Almanac', note: 'Field guide', testId: 'hub-almanac' },
        { place: 'mill', to: '/mill', label: 'Mill', note: millNote(mill, done), testId: 'hub-mill', badge: { count: done, label: 'done with their work' } },
      ],
    },
    {
      name: 'You',
      places: [
        {
          place: 'journal', to: '/journal', label: 'Journal', testId: 'hub-journal',
          note: goalsReady ? 'Rewards wait' : 'Your goals', badge: { count: goalsReady, label: 'goals ready' },
        },
      ],
    },
  ]
  return moorings.map(({ name, places }) => ({ name, places: places.map(berth) }))
}
