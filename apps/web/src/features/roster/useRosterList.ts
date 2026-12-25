import type { RosterPage } from '@hollowtide/contracts'
import { useGetRosterQuery } from '../../api/endpoints'
import type { Order } from './sorts'
import type { RosterFilters } from './useRosterParams'

const EMPTY: RosterPage = { creatures: [], total: 0, page: 1, pageCount: 1 }

export function useRosterList({ team: onlyTeam, ...filters }: RosterFilters, order: Order, team: readonly string[] = []) {
  const isEmpty = onlyTeam && team.length === 0
  const roster = useGetRosterQuery({ ...filters, ...order, ids: onlyTeam ? team.join() : undefined }, { skip: isEmpty })
  return isEmpty ? { ...roster, data: EMPTY } : roster
}
