import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextHappening } from './AmbiencePlayer'
import { AudioManager, type Place, type Tide } from './AudioManager'
import { HAPPENINGS } from './ambience/happenings'
import { fakeAudio, hide, LOUD, type FakeAudio, type FakeGain } from './testing/fakes'

let fake: FakeAudio
const loops = () => fake.context.sources.filter((source) => source.loop)
const lasting = () => loops().filter((source) => source.stopped === null)
const passing = () => fake.context.sources.filter((source) => !source.loop)
const bedsRendered = () => fake.jobs.flatMap((job) => (job.kind === 'bed' ? [`${job.name}${job.part}`] : []))
const settle = () => vi.advanceTimersByTimeAsync(1)

async function at(place: Place | null, tide?: Tide) {
  const audio = new AudioManager()
  audio.configure({ ...LOUD, musicVolume: 0 })
  audio.visit(place, tide)
  audio.unlock()
  await settle()
  return audio
}

describe('ambience', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fake = fakeAudio()
  })
  afterEach(() => {
    hide(false)
    vi.useRealTimers()
  })

  it('waits for the first gesture', async () => {
    const audio = new AudioManager()
    audio.configure(LOUD)
    audio.visit('harbor')
    await settle()
    expect(fake.contexts).toBe(0)
    expect(bedsRendered()).toEqual([])
    audio.unlock()
    await settle()
    expect(bedsRendered()).toEqual(['harbor0', 'harbor1'])
    expect(loops()).toHaveLength(2)
  })

  it('puts the tide on top of the place', async () => {
    const audio = await at('harbor', 'gullRaid')
    expect(lasting()).toHaveLength(4)
    audio.visit('harbor')
    await settle()
    expect(lasting()).toHaveLength(2)
  })

  it('crossfades between places and renders each once', async () => {
    const audio = await at('harbor')
    audio.visit('kiln')
    await settle()
    expect(loops()).toHaveLength(4)
    expect(loops()[0]!.stopped).toBeCloseTo(2.5)
    expect(lasting()).toHaveLength(2)
    audio.visit('harbor')
    await settle()
    expect(bedsRendered()).toEqual(['harbor0', 'harbor1', 'kiln0', 'kiln1'])
  })

  it('stops when muted or turned off, and comes back', async () => {
    const audio = await at('cove')
    audio.configure({ ...LOUD, muted: true })
    expect(lasting()).toHaveLength(0)
    audio.configure(LOUD)
    await settle()
    expect(lasting()).toHaveLength(2)
    audio.configure({ ...LOUD, ambienceVolume: 0 })
    expect(lasting()).toHaveLength(0)
  })

  it('has its own volume', async () => {
    const audio = await at('cove')
    const fader = loops()[0]!.targets[0]!
    const bus = fader.targets[0] as FakeGain
    audio.configure({ ...LOUD, ambienceVolume: 25 })
    expect(bus.gain.last![1]).toBeCloseTo(0.55 * 0.125)
    audio.configure({ ...LOUD, musicVolume: 0, sfxVolume: 0 })
    expect(bus.gain.last![1]).toBeCloseTo(0.55)
  })

  it('lets small things happen, and cleans up after them', async () => {
    const audio = await at('kiln')
    const before = fake.context.wired
    for (let i = 0; i < 60; i++) {
      await vi.advanceTimersByTimeAsync(1000)
      fake.context.pass(1)
    }
    expect(passing().length).toBeGreaterThan(4)
    expect(passing().length).toBeLessThan(41)
    fake.context.pass(3)
    expect(fake.context.wired).toBeLessThanOrEqual(before + 3)
    audio.visit(null)
    fake.context.pass(5)
    const count = passing().length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(passing()).toHaveLength(count)
    expect(loops().every((source) => !source.targets.length)).toBe(true)
  })

  it('rests while the tab is hidden', async () => {
    await at('kiln')
    hide(true)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(passing()).toHaveLength(0)
  })

  it('spreads happenings around their usual pace', () => {
    const waits = Array.from({ length: 400 }, () => nextHappening(HAPPENINGS.harbor).wait)
    const usual = waits.reduce((sum, wait) => sum + wait, 0) / waits.length
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(1.5)
    expect(usual).toBeGreaterThan(2.5)
    expect(usual).toBeLessThan(6)
  })
})

describe('useAmbience', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fake = fakeAudio()
  })
  afterEach(() => vi.useRealTimers())

  it('plays on across screens of one place, and fades out when left', async () => {
    // the shared manager must meet the fake worker
    vi.resetModules()
    const { audio } = await import('./AudioManager')
    const { useAmbience } = await import('./useAmbience')
    audio.configure({ ...LOUD, musicVolume: 0 })
    audio.unlock()
    const first = renderHook(() => useAmbience('vane', { tide: 'fogBell' }))
    await settle()
    expect(lasting()).toHaveLength(4)
    first.unmount()
    const second = renderHook(() => useAmbience('vane', { tide: 'fogBell' }))
    await vi.advanceTimersByTimeAsync(1000)
    expect(loops()).toHaveLength(4)
    expect(lasting()).toHaveLength(4)
    second.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(lasting()).toHaveLength(0)
  })
})
