import type { FilterName, RosterFilters } from '../useRosterParams'

export const titled = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const WORDS: Record<FilterName, (filters: RosterFilters) => string> = {
  search: ({ search }) => `"${search}"`,
  element: ({ element = '' }) => titled(element),
  role: ({ role = '' }) => role,
  ready: () => 'Can evolve',
  team: () => 'In team',
}
export const wordFor = (name: FilterName, filters: RosterFilters) => WORDS[name](filters)
