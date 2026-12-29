import { matchPath } from 'react-router-dom'
import type { Feature } from '@hollowtide/contracts'

export type Door = Feature | 'open'

// Every page address and what it needs, first match wins
export const DOORS: Record<string, Door> = {
  '/login': 'open',
  '/': 'harbour',
  '/cove': 'cove',
  '/starter': 'starter',
  '/encounter': 'encounter',
  '/collection': 'collection',
  '/collection/:id': 'collection',
  '/practice': 'harbour',
  '/practice/evolution': 'evolution',
  '/practice/catching': 'encounter',
  '/practice/:id': 'harbour',
  '/prepare': 'arena',
  // A fight has passed the door it began at
  '/battle': 'open',
  '/adventure': 'adventure',
  '/journal': 'journal',
  '/almanac': 'almanac',
  '/almanac/:id': 'almanac',
  '/tower': 'tower',
  '/deep': 'deep',
  '/deep/:id': 'deep',
  '/mill': 'mill',
  '/duel': 'duels',
  '/duel/battle': 'duels',
  '/settings': 'open',
  '/dev/gallery': 'open',
  '*': 'open',
}

export function doorOf(pathname: string): Door {
  const path = Object.keys(DOORS).find((pattern) => matchPath(pattern, pathname))
  return path ? DOORS[path]! : 'open'
}

// Where a team can be changed, if anywhere yet
export const teamPageOf = (open: readonly Feature[]) => (open.includes('arena') ? '/prepare' : open.includes('collection') ? '/collection' : null)

export const isOpen = (door: Door, open: readonly Feature[]) => door === 'open' || open.includes(door)
