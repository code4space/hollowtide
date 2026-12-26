import type { RosterPage } from '@hollowtide/contracts'
import { useGetRosterQuery, type Outlook } from '../../api/endpoints'
import type { Order } from './sorts'
import type { RosterFilters } from './useRosterParams'

const EMPTY: RosterPage = { creatures: [], total: 0, page: 1, pageCount: 1 }

export function useRosterList({ team: onlyTeam, ...filters }: RosterFilters, order: Order, team: readonly string[] = [], outlook: Outlook = {}) {
  const isEmpty = onlyTeam && team.length === 0
  const roster = useGetRosterQuery({
    ...filters, ...order, ids: onlyTeam ? team.join() : undefined,
    // Only asked with what it depends on, so a pick does not load the page again
    ...(filters.fits ? { team: team.join() } : {}), ...(filters.fits || filters.strong ? outlook : {}),
  }, { skip: isEmpty })
  return isEmpty ? { ...roster, data: EMPTY } : roster
}
