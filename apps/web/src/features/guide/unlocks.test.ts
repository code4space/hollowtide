import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Feature, PlayerView } from '@hollowtide/contracts'
import { learner, player } from '../../test/fixtures'
import { hintsFor } from './hints'
import { firstMemory, useGuideMemory, withMore } from './memory'
import { nextNews } from './unlocks'

const { step } = learner([]).journey

describe('news of what opened', () => {
  const told = { seen: ['cove'] as Feature[], goodbye: false }

  it('keeps quiet when nothing is new', () => {
    expect(nextNews({ open: ['cove'], step }, told)).toBeNull()
  })

  it('tells one after another, and says how many wait', () => {
    const open: Feature[] = ['cove', 'harbour', 'adventure']
    expect(nextNews({ open, step }, told)).toEqual({ kind: 'one', feature: 'harbour', more: 1 })
    expect(nextNews({ open, step }, { ...told, seen: ['cove', 'harbour'] })).toEqual({ kind: 'one', feature: 'adventure', more: 0 })
  })

  it('puts a long queue on one card', () => {
    const open: Feature[] = ['cove', 'harbour', 'adventure', 'encounter', 'collection']
    expect(nextNews({ open, step }, told)).toEqual({ kind: 'many', features: ['harbour', 'adventure', 'encounter', 'collection'] })
  })

  it('says goodbye last, and once', () => {
    expect(nextNews({ open: ['cove', 'duels'], step: null }, told)).toMatchObject({ kind: 'one', feature: 'duels' })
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
    expect(newsFor(later)).toMatchObject({ kind: 'one', feature: 'harbour' })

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
    expect(hintsFor(5, ['guard', 'weak']).map(({ key }) => key)).toEqual(['momentum', 'turn-order', 'draw', 'charm'])
  })

  it('are not given for steps that were done before', () => {
    expect(firstMemory({ open: [], step }).hints).toEqual(['cove-pet', 'cove-feed'])
    expect(firstMemory({ open: [], step: null }).hints).toHaveLength(9)
  })
})
