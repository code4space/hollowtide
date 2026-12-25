import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioManager } from './AudioManager'
import { fakeAudio, hide, LOUD, settle, type FakeAudio, type FakeGain } from './testing/fakes'

let fake: FakeAudio
const tracksRendered = () => fake.jobs.filter((job) => job.kind === 'track').map((job) => job.name)
const loops = () => fake.context.sources.filter((source) => source.loop)

async function playing(name: Parameters<AudioManager['setTrack']>[0]) {
  const audio = new AudioManager()
  audio.configure(LOUD)
  audio.setTrack(name)
  audio.unlock()
  await settle()
  return audio
}

describe('AudioManager', () => {
  beforeEach(() => { fake = fakeAudio() })
  afterEach(() => hide(false))

  it('does nothing without web audio', () => {
    vi.stubGlobal('AudioContext', undefined)
    const audio = new AudioManager()
    expect(() => {
      audio.configure(LOUD)
      audio.setTrack('battle')
      audio.unlock()
      audio.setIntensity(1)
      audio.play('hit')
      audio.jingle('victory')
    }).not.toThrow()
    expect(fake.jobs).toEqual([])
  })

  it('starts both layers together, and once', async () => {
    const audio = await playing('harbor')
    expect(tracksRendered()).toEqual(['harbor'])
    expect(loops()).toHaveLength(2)
    expect(loops()[0]!.started).toEqual(loops()[1]!.started)
    audio.setTrack('harbor')
    await settle()
    expect(loops()).toHaveLength(2)
  })

  it('crossfades to a new track and caches two', async () => {
    const audio = await playing('harbor')
    audio.setTrack('battle')
    await settle()
    expect(loops()).toHaveLength(4)
    expect(loops()[0]!.stopped).toBeCloseTo(1.3)
    audio.setTrack('harbor')
    await settle()
    expect(tracksRendered()).toEqual(['harbor', 'battle'])
    audio.setTrack('kiln')
    await settle()
    audio.setTrack('battle')
    await settle()
    expect(tracksRendered()).toEqual(['harbor', 'battle', 'kiln', 'battle'])
  })

  it('returns to a place at the phrase where it stopped', async () => {
    const audio = await playing('harbor')
    fake.context.currentTime = 17.5
    audio.setTrack('battle')
    await settle()
    audio.setTrack('harbor')
    await settle()
    expect(loops().at(-1)!.started[1]).toBe(16)
  })

  it('changes intensity on the beat without restarting', async () => {
    const audio = await playing('battle')
    const danger = loops()[1]!.targets[0] as FakeGain
    expect(danger.gain.value).toBe(0)
    fake.context.currentTime = 3.2
    audio.setIntensity(1)
    const [, level, at] = danger.gain.last!
    expect(level).toBe(1)
    expect((at - loops()[0]!.started[0]!) % 0.5).toBeCloseTo(0)
    expect(at).toBeGreaterThanOrEqual(3.2)
    expect(loops()).toHaveLength(2)
  })

  it('plays effects with pitch and delay, never when muted', async () => {
    const audio = await playing(null)
    audio.play('bell', { pitch: 1.5, delay: 250 })
    const source = fake.context.sources.at(-1)!
    expect(source.playbackRate.value).toBe(1.5)
    expect(source.started[0]).toBeCloseTo(0.25)
    const count = fake.context.sources.length
    audio.configure({ ...LOUD, muted: true })
    audio.play('hit')
    audio.jingle('caught')
    await settle()
    expect(fake.context.sources).toHaveLength(count)
  })

  it('holds an effect until it is let go', async () => {
    const audio = await playing(null)
    const wired = fake.context.wired
    const letGo = audio.hold('purr')
    expect(loops()).toHaveLength(1)
    expect(loops()[0]!.stopped).toBeNull()
    letGo()
    fake.context.pass(1)
    expect(fake.context.wired).toBe(wired)
    audio.configure({ ...LOUD, sfxVolume: 0 })
    audio.hold('purr')()
    expect(loops()).toHaveLength(1)
  })

  it('ducks the music for a jingle and restores it', async () => {
    const audio = await playing('harbor')
    const fader = loops()[0]!.targets[0]!
    const duck = fader.targets[0]!.targets[0] as FakeGain
    audio.jingle('victory')
    await settle()
    const [down, up] = duck.gain.calls.slice(-2)
    expect(down![1]).toBeLessThan(0.3)
    expect(up![1]).toBe(1)
    expect(up![2]).toBeGreaterThan(down![2])
  })

  it('pauses while the tab is hidden', async () => {
    await playing('harbor')
    hide(true)
    expect(fake.context.suspend).toHaveBeenCalledOnce()
    fake.context.resume.mockClear()
    hide(false)
    expect(fake.context.resume).toHaveBeenCalledOnce()
  })

  it('renders no music while it is turned off', async () => {
    const audio = new AudioManager()
    audio.configure({ ...LOUD, musicVolume: 0 })
    audio.setTrack('kiln')
    audio.unlock()
    await settle()
    expect(tracksRendered()).toEqual([])
    audio.configure(LOUD)
    await settle()
    expect(tracksRendered()).toEqual(['kiln'])
    expect(loops()).toHaveLength(2)
  })
})
