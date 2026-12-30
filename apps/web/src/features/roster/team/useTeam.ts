import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'

export interface Member { id: string; data?: CreatureView; error?: unknown; retry?: () => unknown }

export function useTeam([first, second, third]: readonly string[]): Member[] {
  const queries = [
    useGetCreatureQuery(first ?? skipToken),
    useGetCreatureQuery(second ?? skipToken),
    useGetCreatureQuery(third ?? skipToken),
  ]
  // currentData never shows the creature before
  return [first, second, third].flatMap((id, index) => (id ? [{ id, data: queries[index]!.currentData, error: queries[index]!.error, retry: queries[index]!.refetch }] : []))
}

export const twinIn = (members: Member[], { id, species }: CreatureView) =>
  members.find((member) => member.id !== id && member.data?.species.id === species.id)?.id
