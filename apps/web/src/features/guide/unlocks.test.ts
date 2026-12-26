import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Feature, PlayerView } from '@hollowtide/contracts'
import { JOURNEY } from '../../../../api/src/content/journey'
import { learner, player } from '../../test/fixtures'
import { FEATURE_NEWS } from './features'
import { HINTS, hintsFor } from './hints'
import { firstMemory, useGuideMemory, withMore } from './memory'
import { nextNews, toldByPerrin } from './unlocks'

const stepOf = (id: string) => learner([], { id }).journey.step
const step = stepOf('crew')

describe('news of what opened', () => {
  const told = { seen: ['cove'] as Feature[], goodbye: false }

  it('keeps quiet when nothing is new', () => {
    expect(nextNews({ open: ['cove'], step }, told)).toBeNull()
  })

  it('tells everything that waits at once', () => {
    const open: Feature[] = ['cove', 'harbour', 'adventure']
    expect(nextNews({ open, step }, told)).toEqual({ kind: 'opened', features: ['harbour', 'adventure'] })
    expect(nextNews({ open, step }, { ...told, seen: ['cove', 'harbour'] })).toEqual({ kind: 'opened', features: ['adventure'] })
  })

  it('leaves to Perrin what his own task is about', () => {
    const journey = { open: ['cove', 'journal', 'almanac'] as Feature[], step: stepOf('pages') }
    expect(nextNews(journey, told)).toEqual({ kind: 'opened', features: ['almanac'] })
    expect(toldByPerrin(journey, told)).toEqual(['journal'])
    // Nobody told it while the task was on
    expect(nextNews({ ...journey, step }, told)).toEqual({ kind: 'opened', features: ['journal', 'almanac'] })
  })

  it('keeps the Collection back until there is somebody to put in it', () => {
    const open: Feature[] = ['cove', 'encounter', 'collection']
    expect(nextNews({ open, step: stepOf('company') }, told)).toBeNull()
    expect(nextNews({ open, step: stepOf('word') }, { ...told, seen: ['cove', 'encounter'] })).toEqual({ kind: 'opened', features: ['collection'] })
  })

  it('names the very steps that open these things', () => {
    const opens = (id: string) => JOURNEY.find((one) => one.id === id)?.opens
    for (const [feature, { step: own, after }] of Object.entries(FEATURE_NEWS)) {
      if (own ?? after) expect(opens((own ?? after)!), feature).toContain(feature)
    }
  })

  it('says goodbye last, and once', () => {
    expect(nextNews({ open: ['cove', 'duels'], step: null }, told)).toEqual({ kind: 'opened', features: ['duels'] })
    expect(nextNews({ open: ['cove'], step: null }, told)).toEqual({ kind: 'goodbye' })
    expect(nextNews({ open: ['cove'], step: null }, { ...told, goodbye: true })).toBeNull()
  })
})

describe('what this browser remembers', () => {
  beforeEach(() => localStorage.clear())
  const open = (someone: PlayerView) => renderHook((props: PlayerView) => useGuideMemory(props), { initialProps: someone })
  const newsFor = (someone: PlayerView) => nextNews(someone.journey, open(someone).result.current[0])

  it('has no news for somebody it meets for the first time', () => {
    expect(newsFor(learner(['cove', 'harbour']))).toBeNull()
    localStorage.clear()
    expect(newsFor(player)).toBeNull()
  })

  it('tells what opened while the page was closed or on another device, once', () => {
    open(learner(['cove'])).unmount()
    const later = learner(['cove', 'harbour'])
    expect(newsFor(later)).toEqual({ kind: 'opened', features: ['harbour'] })

    const { result, unmount } = open(later)
    act(() => result.current[1](({ seen }) => ({ seen: withMore(seen, 'harbour') })))
    expect(nextNews(later.journey, result.current[0])).toBeNull()
    unmount()
    expect(newsFor(later)).toBeNull()
  })

  it('keeps players on one browser apart', () => {
    open(learner(['cove'])).unmount()
    expect(newsFor({ ...learner(['cove', 'harbour']), id: 'p2' })).toBeNull()
  })

  it('starts over when the note cannot be read', () => {
    localStorage.setItem('hollowtide.guide.p1', '{"seen":4')
    expect(newsFor(learner(['cove']))).toBeNull()
  })

  it('works where storage is refused', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('refused') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('refused') })
    const { result } = open({ ...learner(['cove']), id: 'p3' })
    act(() => result.current[1](() => ({ folded: true })))
    expect(result.current[0].folded).toBe(true)
    vi.restoreAllMocks()
  })
})

describe('hints', () => {
  it('belong to a step, and only the ones for fights last longer', () => {
    expect(hintsFor(3, []).map(({ key }) => key)).toEqual(['cove-pet', 'cove-feed'])
    expect(hintsFor(8, []).map(({ key }) => key)).toEqual(['momentum', 'claim'])
  })

  it('are not given for steps that were done before', () => {
    expect(firstMemory({ open: [], step }).hints).toEqual(['cove-pet', 'cove-feed'])
    expect(firstMemory({ open: [], step: null }).hints).toHaveLength(HINTS.length)
  })
})
