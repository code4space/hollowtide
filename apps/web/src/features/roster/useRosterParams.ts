import { useSearchParams } from 'react-router-dom'
import type { RosterSort } from '@hollowtide/contracts'
import type { RosterQuery } from '../../api/endpoints'
import { ELEMENTS, ROLES } from '../../lib/game'

export const SORTS: RosterSort[] = ['newest', 'power', 'level', 'tier', 'affinity', 'name']

export type RosterFilters = RosterQuery
export type FilterChange = Partial<Record<'search' | 'role' | 'element' | 'sort' | 'ready' | 'page', string>>

export const readFilters = (params: URLSearchParams): RosterFilters => ({
  page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
  sort: SORTS.find((sort) => sort === params.get('sort')) ?? 'newest',
  role: ROLES.find((role) => role === params.get('role')),
  element: ELEMENTS.find((element) => element === params.get('element')),
  search: params.get('search') || undefined,
  ready: params.get('ready') === '1',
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

export const CLEARED: FilterChange = { search: '', role: '', element: '', ready: '' }
export const activeFilters = ({ search, role, element, ready }: RosterFilters) => [search, role, element, ready].filter(Boolean).length

export function useRosterParams() {
  const [params, setParams] = useSearchParams()
  const update = (change: FilterChange) => setParams((current) => writeFilters(current, change), { replace: true, preventScrollReset: true })
  return { filters: readFilters(params), update }
}
