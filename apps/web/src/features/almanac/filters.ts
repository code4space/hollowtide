import type { AlmanacChapterId, AlmanacEntry, Role } from '@hollowtide/contracts'
import { CHAPTERS, isHidden, isKindred } from './chapters'

export const STATES = ['all', 'unmet', 'met', 'befriended', 'kindred'] as const
export const ROLES = ['all', 'Tanker', 'Combat', 'Support'] as const
export type StateFilter = (typeof STATES)[number]
export type RoleFilter = (typeof ROLES)[number]

export interface Filters {
  find: string
  state: StateFilter
  chapter: AlmanacChapterId | 'all'
  role: Role | 'all'
}

const oneOf = <Value extends string>(value: string | null, options: readonly Value[], otherwise: Value) => options.find((option) => option === value) ?? otherwise

export const readFilters = (query: URLSearchParams): Filters => ({
  find: query.get('find') ?? '',
  state: oneOf(query.get('state'), STATES, 'all'),
  chapter: oneOf(query.get('chapter'), ['all', ...CHAPTERS.map(({ id }) => id)], 'all'),
  role: oneOf(query.get('role'), ROLES, 'all'),
})

// Only what differs from the start is written down
export function writeFilters(filters: Filters): URLSearchParams {
  const query = new URLSearchParams({ page: 'index' })
  for (const [key, value] of Object.entries(filters)) if (value && value !== 'all') query.set(key, value)
  return query
}

const FITS: Record<StateFilter, (entry: AlmanacEntry) => boolean> = {
  all: () => true,
  unmet: ({ state }) => state === 'unknown',
  met: ({ state }) => state === 'met',
  befriended: ({ state }) => state === 'befriended',
  kindred: isKindred,
}

export function search(entries: readonly AlmanacEntry[], { find, state, chapter, role }: Filters) {
  const wanted = find.trim().toLowerCase()
  return entries.filter((entry) =>
    !isHidden(entry)
    && FITS[state](entry)
    && (chapter === 'all' || entry.chapter === chapter)
    && (role === 'all' || entry.species?.role === role)
    && (!wanted || entry.species?.name.toLowerCase().includes(wanted)))
}
