import type { CreatureView } from '@hollowtide/contracts'
import { useGetRosterQuery } from '../../api/endpoints'
import type { Order } from './sorts'
import { useTeam } from './team/useTeam'
import type { RosterFilters } from './useRosterParams'

const NOBODY: readonly string[] = []

function fits({ species }: CreatureView, { search, role, element }: RosterFilters) {
  return (!search || species.name.toLowerCase().includes(search.toLowerCase()))
    && (!role || species.role === role)
    && (!element || species.elements.includes(element))
}

// One page of the server, or the team, which is known here already
export function useRosterList({ team: onlyTeam, ...filters }: RosterFilters, order: Order, team: readonly string[] = NOBODY) {
  const roster = useGetRosterQuery({ ...filters, ...order }, { skip: onlyTeam })
  const members = useTeam(onlyTeam ? team : NOBODY)
  if (!onlyTeam) return roster
  const known = members.flatMap(({ data }) => data ?? [])
  const creatures = known.filter((creature) => fits(creature, { ...filters, team: true }) && (!filters.ready || creature.evolutions.some(({ ready }) => ready)))
  const loading = members.some(({ data, error }) => !data && !error)
  return {
    data: loading ? undefined : { creatures, total: creatures.length, page: 1, pageCount: 1 },
    error: undefined, isError: false, isFetching: loading, refetch: () => undefined,
  }
}
