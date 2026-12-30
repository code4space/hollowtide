import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { besides, CHAPTERS, countsOf, familiesOf, isHeardOf, isInColour, neighbour, spreadOf } from './chapters'
import { walkedTo } from './contents/trail'
import { heightsIn, metresOf } from './creature/size'
import { growTree } from './creature/tree'
import { readFilters, search, writeFilters } from './filters'
import { branch, entry, known, makeView } from './testing'

const { entries } = makeView()
const PUBLIC = path.resolve(import.meta.dirname, '../../../public')
const ids = (list: readonly { id: number }[]) => list.map(({ id }) => id)

describe('chapters', () => {
  it('leaves a torn corner for a form only once its family was met', () => {
    const [family] = familiesOf(entries, 'ember')
    expect(ids(family!.members)).toEqual([2201, 2202, 2203])
    expect(family!.torn?.id).toBe(2207)
    const strangers = [entry(2201), entry(2207, { source: 'branch' })]
    expect(familiesOf(strangers, 'ember')[0]!.torn).toBeNull()
    expect(isHeardOf(strangers, 2207)).toBe(false)
    expect(isHeardOf(entries, 2207)).toBe(true)
  })

  it('is complete with every form befriended, and for wardens met', () => {
    expect(countsOf(entries, 'ember')).toEqual({ befriended: 1, met: 2, total: 3, complete: false })
    expect(countsOf(entries, 'tide').complete).toBe(true)
    expect(countsOf([known(3101, 'Tollgrim', { chapter: 'warden', state: 'met' })], 'warden').complete).toBe(true)
    expect(countsOf([known(3201, 'Harrowhull', { chapter: 'sleeper', state: 'met' }), entry(3202, { chapter: 'sleeper' })], 'sleeper')).toMatchObject({ met: 1, total: 2, complete: false })
  })

  it('colours a beast once it was beaten, or put to sleep', () => {
    const colours = (['warden', 'sleeper', 'ember'] as const).map((chapter) => [1, 2].map((knowledge) => isInColour(known(1, 'Somebody', { chapter, state: 'met', knowledge: knowledge as 1 }))))
    expect(colours).toEqual([[false, true], [false, true], [false, false]])
  })

  it('has cloth, wax, ground and a place for every chapter', () => {
    const files = CHAPTERS.flatMap(({ id }) => [`book/ribbon/${id}`, `book/ribbon/${id}-open`, `book/seal/${id}`, `diorama/${id}`, ...['line', 'pair', 'one', 'small'].map((size) => `book/ground/${id}-${size}`)])
    expect(files.filter((file) => !existsSync(path.join(PUBLIC, `${file}.png`)))).toEqual([])
  })

  it('goes round the ribbons and past hidden pages', () => {
    expect(neighbour('contents', -1)).toBe('sleeper')
    expect(neighbour('sleeper', 1)).toBe('contents')
    expect(spreadOf('nonsense')).toBe('contents')
    expect(besides(entries, 2203)).toEqual({ previous: 2202, following: 3101 })
    expect(besides(entries, 2101)).toEqual({ previous: null, following: 2201 })
  })
})

describe('filters', () => {
  const found = (query: string) => ids(search(entries, readFilters(new URLSearchParams(query))))

  it('finds by name, state, chapter and role', () => {
    expect(found('')).toEqual([2101, 2201, 2202, 2203, 3101])
    expect(found('find= CINDER ')).toEqual([2201])
    expect(found('state=unmet')).toEqual([2203, 3101])
    expect(found('state=met')).toEqual([2202])
    expect(found('state=befriended&chapter=ember')).toEqual([2201])
    expect(found('state=kindred')).toEqual([2201])
    expect(found('role=Tanker')).toEqual([])
  })

  it('survives a round trip and ignores nonsense', () => {
    const filters = { find: 'otter', state: 'met', chapter: 'tide', role: 'Support' } as const
    expect(readFilters(writeFilters(filters))).toEqual(filters)
    expect(writeFilters(readFilters(new URLSearchParams('state=dancing&role=Cook'))).toString()).toBe('page=index')
  })
})

describe('drawings', () => {
  it('walks the road camp by camp', () => {
    const stops = [10, 25, 40, 55, 70]
    const road = [0, 5, 10, 24, 25, 70].map((befriended) => walkedTo(befriended, 70, stops))
    expect(road).toEqual([...road].sort((a, b) => a - b))
    expect(road[0]).toBe(2)
    expect(walkedTo(70, 70, stops)).toBeLessThanOrEqual(97)
  })

  it('measures against a person', () => {
    expect(metresOf('5.2 m, 14,000 kg')).toBe(5.2)
    expect(metresOf('unheard of')).toBeNaN()
    expect(heightsIn(60, 0.5).person).toBe(60)
    expect(heightsIn(60, 0.01).kin).toBeGreaterThan(3)
    expect(heightsIn(60, 6)).toMatchObject({ kin: 60, person: 17 })
  })

  it('lets the second way to grow start a row below', () => {
    const twigs = growTree([branch(1, null), branch(2, 1), branch(3, 2), branch(4, 2)])
    expect(twigs.map(({ id, column, row, drop }) => [id, column, row, drop])).toEqual([[1, 0, 0, 0], [2, 1, 0, 0], [3, 2, 0, 0], [4, 2, 1, 1]])
  })
})
