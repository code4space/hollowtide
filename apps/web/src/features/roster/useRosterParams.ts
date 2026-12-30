import { useLocation, useSearchParams } from 'react-router-dom'
import type { Element, Role, TalentId, Tier } from '@hollowtide/contracts'
import { ELEMENTS, ROLES } from '../../lib/game'
import { TIERS } from './rarity'
import { talentOf } from './talents'

// Who is shown. In which order is a preference, see useOrder
export interface RosterFilters {
  page: number
  search?: string
  role?: Role
  element?: Element
  tier?: Tier
  // What it can do
  talent?: TalentId
  // Could evolve now
  ready: boolean
  // Only the chosen team
  team: boolean
  // Would do the team good
  fits: boolean
  // Hits the coming foes hard
  strong: boolean
}
export type FilterName = Exclude<keyof RosterFilters, 'page'>
export type FilterChange = Partial<Record<keyof RosterFilters, string>>

export const readFilters = (params: URLSearchParams): RosterFilters => ({
  page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
  role: ROLES.find((role) => role === params.get('role')),
  element: ELEMENTS.find((element) => element === params.get('element')),
  tier: TIERS.find((tier) => String(tier) === params.get('tier')),
  talent: talentOf(params.get('talent')),
  search: params.get('search') || undefined,
  ready: params.get('ready') === '1',
  team: params.get('team') === '1',
  fits: params.get('fits') === '1',
  strong: params.get('strong') === '1',
})

export function writeFilters(current: URLSearchParams, change: FilterChange) {
  const next = new URLSearchParams(current)
  // Another filter starts at the first page again
  if (!('page' in change)) next.delete('page')
  for (const [key, value] of Object.entries(change)) {
    if (value) next.set(key, value)
    else next.delete(key)
  }
  return next
}

const FILTERS: readonly FilterName[] = ['search', 'talent', 'element', 'role', 'tier', 'fits', 'strong', 'ready', 'team']
export const CLEARED: FilterChange = Object.fromEntries(FILTERS.map((name) => [name, '']))
export const activeFilters = (filters: RosterFilters) => FILTERS.filter((name) => filters[name])

export function useRosterParams() {
  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const update = (change: FilterChange) => setParams((current) => writeFilters(current, change), { replace: true, preventScrollReset: true, state })
  return { filters: readFilters(params), update }
}
