import type { Outlook } from '../../api/endpoints'
import { useOrder } from './useOrder'
import { useRosterList } from './useRosterList'
import { useRosterParams, type RosterFilters } from './useRosterParams'

export interface ShelfOptions {
  // Offers the "Can evolve" filter
  evolving?: boolean
  // Offers the "In team" filter
  team?: readonly string[]
  // Offers "Fits this team", and "Strong here" against known foes
  outlook?: Outlook
}
export interface Offers { evolving: boolean; teaming: boolean; fitting: boolean; fighting: boolean }

// Who stands on the shelves, and in which order. Filters live in the address
export function useShelf({ evolving = false, team, outlook }: ShelfOptions) {
  const { filters, update } = useRosterParams()
  const { order, choose } = useOrder()
  const offers: Offers = { evolving, teaming: team !== undefined, fitting: outlook !== undefined && team!.length > 0, fighting: Boolean(outlook?.foes) }
  const wanted: RosterFilters = {
    ...filters, ready: offers.evolving && filters.ready, team: offers.teaming && filters.team, fits: offers.fitting && filters.fits, strong: offers.fighting && filters.strong,
  }
  const roster = useRosterList(wanted, order, team, outlook)
  return { offers, wanted, order, choose, update, roster }
}
export type Shelf = ReturnType<typeof useShelf>
