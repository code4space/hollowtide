import { skipToken } from '@reduxjs/toolkit/query'
import { useGetCreatureQuery } from '../../api/endpoints'

export interface Member { id: string; name: string; sprite: string }

// Three places, empty ones stay null
export function useTeam([a, b, c]: readonly string[]): (Member | null)[] {
  const answers = [useGetCreatureQuery(a ?? skipToken), useGetCreatureQuery(b ?? skipToken), useGetCreatureQuery(c ?? skipToken)]
  return answers.map(({ currentData: creature }) => creature ? { id: creature.id, name: creature.species.name, sprite: creature.species.sprite } : null)
}
