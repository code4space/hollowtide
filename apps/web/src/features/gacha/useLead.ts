import { useGetCreatureQuery, useGetPlayerQuery } from '../../api/endpoints'

// Who walks in front, and may speak for the player
export function useLead(): string | null {
  const lead = useGetPlayerQuery().data?.loadout[0]
  const { currentData } = useGetCreatureQuery(lead ?? '', { skip: !lead })
  return lead ? (currentData?.species.name ?? 'your lead') : null
}
