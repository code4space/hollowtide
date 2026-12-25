import { describe, expect, it } from 'vitest'
import { activeFilters, CLEARED, readFilters, writeFilters } from './useRosterParams'

const read = (query: string) => readFilters(new URLSearchParams(query))
const write = (query: string, change: Parameters<typeof writeFilters>[1]) => writeFilters(new URLSearchParams(query), change).toString()

describe('filters in the address', () => {
  it('reads them back', () => {
    expect(read('page=3&role=Tanker&element=tide&search=brine&ready=1&team=1')).toEqual({ page: 3, role: 'Tanker', element: 'tide', search: 'brine', ready: true, team: true })
  })

  it('ignores what makes no sense', () => {
    expect(read('page=-2&role=Chef&element=soup')).toEqual({ page: 1, role: undefined, element: undefined, search: undefined, ready: false, team: false })
  })

  it('starts at the first page again with another filter', () => {
    expect(write('page=4&sort=level', { element: 'ember' })).toBe('sort=level&element=ember')
    expect(write('element=ember', { page: '2' })).toBe('element=ember&page=2')
  })

  it('clears the filters and keeps the order of a shared link', () => {
    const cleared = write('sort=level&role=Tanker&element=tide&search=a&ready=1&team=1', CLEARED)
    expect(cleared).toBe('sort=level')
    expect(activeFilters(read(cleared))).toEqual([])
    expect(activeFilters(read('role=Tanker&ready=1'))).toEqual(['role', 'ready'])
  })
})
