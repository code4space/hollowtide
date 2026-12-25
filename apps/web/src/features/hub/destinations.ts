import type { PlayerView } from '@hollowtide/contracts'
import type { Place } from '../../lib/art'

export interface Destination {
  place: Place
  to: string
  label: string
  note: string
  testId: string
  badge?: { count: number; label: string }
}
export interface Mooring { name: string; places: Destination[] }

export function destinationsFor({ balances, towerBest, creatureCount, goalsReady }: PlayerView, callers = 0): Mooring[] {
  return [
    {
      name: 'Go out',
      places: [
        { place: 'adventure', to: '/adventure', label: 'Adventure', note: 'Sail the isles', testId: 'hub-adventure' },
        { place: 'arena', to: '/prepare', label: 'Arena', note: 'Practice fights', testId: 'hub-battle' },
        { place: 'tower', to: '/tower', label: 'Tower', note: towerBest ? `Best floor ${towerBest}` : 'Not climbed yet', testId: 'hub-tower' },
        {
          place: 'duels', to: '/duel', label: 'Duels', testId: 'hub-duel',
          note: callers ? 'Someone calls' : 'Rivals, friends', badge: { count: callers, label: 'waiting for you' },
        },
      ],
    },
    {
      name: 'Crew',
      places: [
        { place: 'encounter', to: '/encounter', label: 'Encounter', note: `${balances.draw} draws ready`, testId: 'hub-encounter' },
        { place: 'collection', to: '/collection', label: 'Collection', note: `${creatureCount} caught`, testId: 'hub-collection' },
        { place: 'almanac', to: '/almanac', label: 'Almanac', note: 'Field guide', testId: 'hub-almanac' },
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
}
