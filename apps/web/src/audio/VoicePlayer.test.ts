import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioManager } from './AudioManager'
import { ClipCache } from './ClipCache'
import { FORMS } from './names'
import type { Job } from './perform'
import { fakeAudio, FakeBuffer, FakeGain, FakePanner, hide, LOUD, settle, type FakeAudio, type FakeSource } from './testing/fakes'

let fake: FakeAudio
const voiceJobs = () => fake.jobs.filter((job): job is Extract<Job, { kind: 'voice' }> => job.kind === 'voice')
const heard = () => fake.context.sources
const alive = () => heard().filter((source) => source.stopped === null && source.onended)
const gainOf = (source: FakeSource) => source.targets[0] as FakeGain
const crowd = FORMS.slice(0, 12)

async function awake() {
  const audio = new AudioManager()
  audio.configure(LOUD)
  audio.unlock()
  await settle()
  return audio
}

describe('voices', () => {
  beforeEach(() => { fake = fakeAudio() })
  afterEach(() => hide(false))

  it('says nothing before the first gesture', async () => {
    const audio = new AudioManager()
    audio.configure(LOUD)
    audio.voice('brinepup', 'happy')
    audio.prepareVoices(['brinepup'])
    await settle()
    expect(fake.contexts).toBe(0)
    audio.unlock()
    await settle()
    expect(heard()).toHaveLength(0)
  })

  it('speaks with pan and volume, and in the second voice', async () => {
    const audio = await awake()
    audio.voice('brinepup', 'happy', { pan: -3, volume: 0.5, own: true })
    await settle()
    const [source] = heard()
    expect(voiceJobs()).toEqual([{ kind: 'voice', form: 'brinepup', call: 'happy', variant: 0, own: true }])
    expect((gainOf(source!).targets[0] as FakePanner).pan.value).toBe(-1)
    expect(gainOf(source!).gain.value).toBeCloseTo(0.35)
  })

  it('ignores creatures it does not know', async () => {
    const audio = await awake()
    audio.voice('somebody', 'happy')
    audio.prepareVoices(['somebody'])
    await settle()
    expect(voiceJobs()).toEqual([])
  })

  it('lets one creature idle at a time, with a pause between', async () => {
    const audio = await awake()
    for (const form of crowd) audio.voice(form, 'idle')
    await settle()
    expect(heard()).toHaveLength(1)
    fake.context.pass(1.5)
    audio.voice('cinderkid', 'idle')
    await settle()
    expect(heard()).toHaveLength(1)
    fake.context.pass(4)
    audio.voice('cinderkid', 'idle')
    await settle()
    expect(heard()).toHaveLength(2)
  })

  it('never repeats an idle call twice in a row', async () => {
    const audio = await awake()
    for (let i = 0; i < 40; i++) {
      audio.voice('brinepup', 'idle')
      await settle()
      fake.context.pass(6)
    }
    const clips = heard().map((source) => source.buffer)
    expect(clips).toHaveLength(40)
    expect(new Set(clips).size).toBe(3)
    expect(clips.some((clip, i) => clip === clips[i - 1])).toBe(false)
  })

  it('caps how many speak at once, and lets a fight through', async () => {
    const audio = await awake()
    for (const form of crowd) audio.voice(form, 'happy')
    await settle()
    expect(alive()).toHaveLength(5)
    audio.voice('forgehorn', 'attack')
    await settle()
    expect(alive()).toHaveLength(5)
    expect(alive()).toContain(heard().at(-1))
    expect(heard()).toHaveLength(6)
  })

  it('hushes idle calls for an attack', async () => {
    const audio = await awake()
    audio.voice('brinepup', 'idle')
    await settle()
    audio.voice('cinderkid', 'attack')
    await settle()
    expect(heard()[0]!.stopped).not.toBeNull()
    expect(alive()).toHaveLength(1)
  })

  it('thins out equal calls in a row', async () => {
    const audio = await awake()
    for (let i = 0; i < 20; i++) {
      audio.voice('brinepup', 'hurt')
      await settle()
      fake.context.pass(0.1)
    }
    expect(heard().length).toBeGreaterThan(2)
    expect(heard().length).toBeLessThan(8)
  })

  it('stops everyone when the scene changes, also those still on their way', async () => {
    const audio = await awake()
    audio.voice('brinepup', 'skill')
    await settle()
    audio.voice('cinderkid', 'skill')
    audio.quietVoices()
    await settle()
    expect(heard()).toHaveLength(1)
    expect(heard()[0]!.stopped).toBeLessThan(0.2)
    expect(gainOf(heard()[0]!).gain.last![1]).toBe(0)
  })

  it('drops a call that comes too late', async () => {
    const audio = await awake()
    audio.voice('brinepup', 'attack')
    fake.context.currentTime += 1
    await settle()
    expect(heard()).toHaveLength(0)
  })

  it.each([
    ['muted', (audio: AudioManager) => audio.configure({ ...LOUD, muted: true })],
    ['turned down', (audio: AudioManager) => audio.configure({ ...LOUD, sfxVolume: 0 })],
    ['hidden', () => hide(true)],
  ])('is silent at once when %s', async (_, silence) => {
    const audio = await awake()
    audio.voice('brinepup', 'skill')
    await settle()
    silence(audio)
    expect(alive()).toHaveLength(0)
    audio.voice('cinderkid', 'attack')
    await settle()
    expect(heard()).toHaveLength(1)
  })

  it('leaves no nodes behind after 200 calls', async () => {
    const audio = await awake()
    const before = fake.context.wired
    for (let i = 0; i < 200; i++) {
      audio.voice(FORMS[i % 7]!, i % 3 ? 'attack' : 'happy')
      await settle()
      fake.context.pass(0.3)
    }
    fake.context.pass(5)
    expect(heard().length).toBeGreaterThan(100)
    expect(fake.context.wired).toBe(before)
  })

  it('has everything ready for those on screen, and renders it once', async () => {
    const audio = await awake()
    audio.prepareVoices(['brinepup', { form: 'cinderkid', own: true }])
    await vi.waitFor(() => expect(voiceJobs()).toHaveLength(20))
    expect(voiceJobs()[0]).toMatchObject({ form: 'brinepup', call: 'idle' })
    audio.voice('brinepup', 'attack')
    expect(heard()).toHaveLength(1)
    expect(voiceJobs()).toHaveLength(20)
  })

  it('stops preparing before the cache overflows', async () => {
    const audio = await awake()
    audio.prepareVoices([...FORMS])
    await vi.waitFor(() => expect(voiceJobs().length).toBeGreaterThan(70))
    await settle()
    expect(voiceJobs().length).toBeLessThan(76)
  })
})

describe('clip cache', () => {
  const clip = (seconds: number, channels = 1) => new FakeBuffer({ length: seconds * 100, numberOfChannels: channels, sampleRate: 100 }) as unknown as AudioBuffer

  it('drops the clip used longest ago, and counts both sides of stereo', () => {
    const cache = new ClipCache(10)
    cache.add('a', clip(4))
    cache.add('b', clip(4))
    cache.get('a')
    cache.add('c', clip(2, 2))
    expect([cache.has('a'), cache.has('b'), cache.has('c')]).toEqual([true, false, true])
    expect(cache.seconds).toBe(8)
  })

  it('counts a replaced clip once', () => {
    const cache = new ClipCache(10)
    cache.add('a', clip(4))
    cache.add('a', clip(5))
    expect(cache.seconds).toBe(5)
  })
})
