import { useLayoutEffect } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { TEAM_SIZE } from '../../../lib/game'
import { remember } from './souls'

export interface CrewPlace { id: string; creature: CreatureView | null; lost: (() => void) | null }

// One call for each place in the team, always in the same order
export function useCrew(loadout: readonly string[]): { crew: CrewPlace[]; empty: number } {
  const queries = [useGetCreatureQuery(loadout[0] ?? skipToken), useGetCreatureQuery(loadout[1] ?? skipToken), useGetCreatureQuery(loadout[2] ?? skipToken)]
  const crew = loadout.slice(0, TEAM_SIZE).map((id, i) => {
    const { data, isError, refetch } = queries[i]!
    return { id, creature: data ?? null, lost: isError && !data ? () => void refetch() : null }
  })
  // Before the crew layer invites them
  useLayoutEffect(() => remember(crew.flatMap(({ creature }) => creature ?? [])))
  return { crew, empty: TEAM_SIZE - crew.length }
}
