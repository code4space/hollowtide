import { RARITY_NAMES } from '../rarity'
import { TALENTS } from '../talents'
import type { FilterName, RosterFilters } from '../useRosterParams'

export const titled = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const WORDS: Record<FilterName, (filters: RosterFilters) => string> = {
  search: ({ search }) => `"${search}"`,
  talent: ({ talent }) => (talent ? TALENTS[talent].name : ''),
  element: ({ element = '' }) => titled(element),
  role: ({ role = '' }) => role,
  tier: ({ tier }) => (tier ? RARITY_NAMES[tier] : ''),
  fits: () => 'Fits this team',
  strong: () => 'Strong here',
  ready: () => 'Can evolve',
  team: () => 'In team',
}
export const wordFor = (name: FilterName, filters: RosterFilters) => WORDS[name](filters)
