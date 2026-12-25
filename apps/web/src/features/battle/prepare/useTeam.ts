import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView, Element } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'

export interface Member { id: string; data?: CreatureView; error?: unknown }

export function useTeam([first, second, third]: string[]): Member[] {
  const queries = [
    useGetCreatureQuery(first ?? skipToken),
    useGetCreatureQuery(second ?? skipToken),
    useGetCreatureQuery(third ?? skipToken),
  ]
  // currentData never shows the creature before
  return [first, second, third].flatMap((id, index) => (id ? [{ id, data: queries[index]!.currentData, error: queries[index]!.error }] : []))
}

// How many members each element hurts
export function weaknessesOf(team: CreatureView[]) {
  const hurt = new Map<Element, string[]>()
  for (const { species } of team) {
    for (const element of species.weakTo) hurt.set(element, [...(hurt.get(element) ?? []), species.name])
  }
  return [...hurt].sort(([, a], [, b]) => b.length - a.length)
}
