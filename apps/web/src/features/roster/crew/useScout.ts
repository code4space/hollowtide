import { skipToken } from '@reduxjs/toolkit/query'
import { useGetScoutQuery, type Outlook } from '../../../api/endpoints'

// The team as it stands, and what everybody on the page would change
export function useScout(team: readonly string[], looks: readonly string[], outlook: Outlook, ready = true) {
  const { data, currentData, isError, refetch } = useGetScoutQuery(ready && team.length + looks.length > 0 ? { team: team.join(), looks: looks.join(), ...outlook } : skipToken)
  // The answer before stays until the next one is here
  const view = currentData ?? data
  return {
    report: view?.team,
    lookFor: (id: string) => view?.looks.find((look) => look.id === id),
    stale: view !== undefined && currentData === undefined,
    failed: isError,
    retry: refetch,
  }
}
export type Scouting = ReturnType<typeof useScout>
