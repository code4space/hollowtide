import { act, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpeciesView } from '@hollowtide/contracts'
import { listen } from '../../../test/heard'
import { CAIRNOX, DOLMENACE, NYAMINYUT, NYUMBRA } from '../testing'
import { LostPage } from './LostPage'
import { CALM_PROLOGUE, PROLOGUE } from './prologue'
import { BEATS, CALM, endOf, NAMED } from './timeline'
import { useRite } from './useRite'

const NEWS = 2
const FRAME = 20
let sounds: ReturnType<typeof listen>

beforeEach(() => {
  vi.useFakeTimers()
  sounds = listen()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete document.documentElement.dataset.motion
})

const pass = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))
function perform(from: SpeciesView, to: SpeciesView) {
  const canvas = { current: null }
  return renderHook(() => useRite(canvas, { from, to, news: NEWS }))
}
const near = (name: string, second: number) => {
  const all = sounds.all(name)
  expect(all, name).toHaveLength(1)
  expect(Math.abs(all[0]!.at - second * 1000), `${name} at ${all[0]!.at}`).toBeLessThanOrEqual(FRAME * 3)
}

describe('what is heard of a change', () => {
  it('follows the picture of a great one, beat by beat', async () => {
    perform(NYAMINYUT, NYUMBRA)
    await pass(PROLOGUE.end + endOf(NEWS) + 1)
    near('stillWater', 0.15)
    near('reflection', PROLOGUE.rise)
    near('greatLight', PROLOGUE.end + BEATS.light)
    near('riteNyumbra', PROLOGUE.end + BEATS.swap + 1.1)
    near('greatLand', PROLOGUE.end + BEATS.land)
    near('evolvedGreat', PROLOGUE.end + NAMED)
    for (const name of ['evolve', 'evolved', 'hit', 'riteBreadnought']) expect(sounds.count(name), name).toBe(0)
    expect(sounds.parts).toEqual(['rites'])
  })

  it('stays with the small sounds for a small one', async () => {
    perform(CAIRNOX, CAIRNOX)
    await pass(endOf(NEWS) + 1)
    near('evolve', BEATS.light)
    near('evolved', NAMED)
    expect(sounds.names().filter((name) => /great|rite|Water|reflection/i.test(name))).toEqual([])
    expect(sounds.parts).toEqual([])
  })

  it('ends with a skip, but for the theme, and plays nothing twice', async () => {
    const { result } = perform(CAIRNOX, DOLMENACE)
    await pass(PROLOGUE.end + BEATS.light + 0.3)
    const before = sounds.heard.length
    act(() => result.current.skip())
    expect(sounds.heard.slice(0, before).every(({ stopped }) => stopped !== null)).toBe(true)
    await pass(8)
    expect(sounds.names().slice(before)).toEqual(['evolvedGreat'])
    expect(sounds.all('evolvedGreat')[0]!.stopped).toBeNull()
  })

  it('lets a theme that has begun ring on through a skip', async () => {
    const { result } = perform(CAIRNOX, DOLMENACE)
    await pass(PROLOGUE.end + NAMED + 0.2)
    act(() => result.current.skip())
    await pass(3)
    expect(sounds.count('evolvedGreat')).toBe(1)
    expect(sounds.all('evolvedGreat')[0]!.stopped).toBeNull()
  })

  it('stops everything when somebody leaves in the middle', async () => {
    const { unmount } = perform(CAIRNOX, DOLMENACE)
    await pass(PROLOGUE.end + NAMED + 0.1)
    unmount()
    const played = sounds.heard.length
    await pass(8)
    expect(sounds.heard).toHaveLength(played)
    expect(sounds.heard.every(({ stopped }) => stopped !== null)).toBe(true)
  })

  it('is short and quiet for calm eyes', async () => {
    document.documentElement.dataset.motion = 'reduced'
    perform(CAIRNOX, DOLMENACE)
    await pass(6)
    expect(sounds.names()).toEqual(['stillWater', 'evolvedGreat'])
    near('evolvedGreat', CALM_PROLOGUE + CALM.fade)
  })

  it('takes what a lost page still had to say with it', async () => {
    const { unmount } = render(<LostPage species={NYUMBRA} />)
    expect(sounds.names()).toEqual(['page', 'page', 'claim'])
    await pass(0.4)
    unmount()
    expect(sounds.heard.every(({ stopped }) => stopped !== null)).toBe(true)
  })

  it('waits where it was while the tab sleeps', async () => {
    perform(CAIRNOX, DOLMENACE)
    await pass(1)
    vi.stubGlobal('requestAnimationFrame', () => 0)
    await pass(0.1)
    const before = sounds.heard.length
    await pass(30)
    expect(sounds.heard).toHaveLength(before)
    vi.unstubAllGlobals()
  })
})
