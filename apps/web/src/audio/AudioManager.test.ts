import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioManager } from './AudioManager'
import { fakeAudio, hide, LOUD, settle, type FakeAudio, type FakeGain, type FakeSource } from './testing/fakes'

let fake: FakeAudio
const tracksRendered = () => fake.jobs.filter((job) => job.kind === 'track').map((job) => job.name)
const loops = () => fake.context.sources.filter((source) => source.loop)
const effects = () => fake.context.sources.filter((source) => !source.loop)
const fadeOf = (source: FakeSource) => (source.targets[0] as FakeGain).gain

/** Gains the music passes on its way out. */
function musicPath(source: FakeSource) {
  const bus = source.targets[0]!.targets[0]!
  const duck = bus.targets[0] as FakeGain
  return { duck: duck.gain, hushed: (duck.targets[0] as FakeGain).gain }
}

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

  it('adds the layers of a Sleeper one after another', async () => {
    const audio = await playing('harrowhull')
    const levels = () => loops().slice(1).map(({ targets }) => (targets[0] as FakeGain).gain.last?.[1] ?? 0)
    expect(levels()).toEqual([0, 0])
    audio.setIntensity(1)
    expect(levels()).toEqual([1, 0])
    audio.setIntensity(2)
    expect(levels()).toEqual([1, 1])
    audio.setIntensity(0)
    expect(levels()).toEqual([0, 0])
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

  it('lets a loop follow the pace of a wheel', async () => {
    const audio = await playing(null)
    audio.prepareFor('mill')
    await settle()
    const wheel = audio.loop('millWheel')
    const [source] = loops()
    const level = fadeOf(source!)
    wheel.pace(1.2)
    expect(source!.playbackRate.last![1]).toBeGreaterThan(1)
    expect(level.last![1]).toBe(1)
    wheel.pace(0)
    expect(source!.playbackRate.last![1]).toBeLessThan(0.7)
    expect(level.last![1]).toBe(0)
    wheel.stop()
    wheel.stop()
    expect(source!.stopped).not.toBeNull()
    wheel.pace(1)
    expect(level.last![1]).toBe(0)
  })

  it('prepares the sounds of a part when they are first asked for, and only once', async () => {
    const audio = await playing(null)
    const rendered = () => fake.jobs.filter((job) => job.kind === 'sound' && job.name === 'millWheel')
    expect(rendered()).toHaveLength(0)
    const wheel = audio.loop('millWheel')
    expect(loops()).toHaveLength(0)
    await settle()
    expect(loops()).toHaveLength(1)
    wheel.stop()
    audio.prepareFor('mill')
    await settle()
    expect(rendered()).toHaveLength(1)
  })

  it('lets an open screen go before everything that can wait', async () => {
    const audio = new AudioManager()
    audio.configure(LOUD)
    audio.prepareFor('plans')
    audio.unlock()
    await settle()
    const order = fake.jobs.flatMap((job) => (job.kind === 'sound' ? [job.name] : []))
    expect(order.indexOf('waxSeal')).toBeLessThan(8)
    expect(new Set(order).size).toBe(order.length)
    expect(order.length).toBeGreaterThan(200)
  })

  it('renders a sound that two parts share only once', async () => {
    const audio = await playing(null)
    audio.prepareFor('mill')
    await settle()
    audio.play('echoIn')
    await settle()
    const rendered = (name: string) => fake.jobs.filter((job) => job.kind === 'sound' && job.name === name)
    expect(rendered('echoIn')).toHaveLength(1)
    expect(rendered('mastery')).toHaveLength(0)
  })

  it('never starts a loop that was stopped before it was ready', async () => {
    const audio = await playing(null)
    audio.loop('millWheel').stop()
    await settle()
    expect(loops()).toHaveLength(0)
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

  it('ends a theme with the screen it belongs to', async () => {
    const audio = await playing('harbor')
    audio.jingle('victory')
    await settle()
    const [theme] = effects()
    expect(theme!.stopped).toBeNull()
    audio.setTrack('battle')
    expect(theme!.stopped).not.toBeNull()
    const count = effects().length
    // Still being rendered when the player leaves
    audio.jingle('caught')
    audio.setTrack('harbor')
    await settle()
    expect(effects()).toHaveLength(count)
  })

  it('fades a stopped effect out once', async () => {
    const audio = await playing(null)
    const voice = audio.play('riser')
    const [source] = effects()
    fake.context.currentTime = 1
    voice.stop(0.5)
    expect(fadeOf(source!).last).toEqual(['ramp', 0, 1.5])
    expect(source!.stopped).toBe(1.5)
    fake.context.currentTime = 1.2
    voice.stop()
    expect(source!.stopped).toBe(1.5)
  })

  it('stops with a short fade by default', async () => {
    const audio = await playing(null)
    audio.play('riser').stop()
    expect(effects()[0]!.stopped).toBeCloseTo(0.08)
  })

  it('lets go of an effect that has ended', async () => {
    const audio = await playing(null)
    const voice = audio.play('heart')
    const [source] = effects()
    const gain = source!.targets[0]!
    source!.onended!()
    expect([source!.targets, gain.targets]).toEqual([[], []])
    voice.stop()
    expect(source!.stopped).toBeNull()
  })

  it('plays an effect again right after it was stopped', async () => {
    const audio = await playing(null)
    audio.play('reeds')
    audio.play('reeds')
    expect(effects()).toHaveLength(1)
    audio.play('heart').stop()
    audio.play('heart')
    expect(effects()).toHaveLength(3)
  })

  it('returns a harmless handle when nothing sounds', async () => {
    const audio = new AudioManager()
    audio.configure(LOUD)
    audio.play('drop').stop()
    audio.jingle('rare').stop()
    audio.unlock()
    audio.play('drop').stop()
    await settle()
    hide(true)
    audio.play('drop').stop()
    const theme = audio.jingle('rare')
    await settle()
    theme.stop()
    hide(false)
    audio.configure({ ...LOUD, muted: true })
    audio.play('drop').stop()
    audio.jingle('rare').stop()
    await settle()
    expect(effects()).toEqual([])
  })

  it('cancels a jingle that is stopped before it has loaded', async () => {
    const audio = await playing('harbor')
    const { duck } = musicPath(loops()[0]!)
    audio.jingle('ancient').stop()
    await settle()
    expect(effects()).toEqual([])
    expect(duck.calls).toEqual([])
  })

  it('returns the music as soon as a jingle is stopped', async () => {
    const audio = await playing('harbor')
    const { duck } = musicPath(loops()[0]!)
    const theme = audio.jingle('legend')
    await settle()
    fake.context.currentTime = 2
    theme.stop()
    expect(effects()[0]!.stopped).toBeCloseTo(2.08)
    expect(duck.last).toEqual(['target', 1, 2])
  })

  it('keeps the music down for a jingle that replaced the stopped one', async () => {
    const audio = await playing('harbor')
    const { duck } = musicPath(loops()[0]!)
    const first = audio.jingle('rare')
    await settle()
    fake.context.currentTime = 1
    audio.jingle('epic')
    await settle()
    expect(effects()[0]!.stopped).toBeCloseTo(1.25)
    const planned = duck.calls.length
    first.stop()
    expect(duck.calls).toHaveLength(planned)
    expect(duck.last![2]).toBeGreaterThan(2)
  })

  it('remembers a hush from before the unlock and keeps it across tracks', async () => {
    const audio = new AudioManager()
    audio.configure(LOUD)
    audio.hush(0.2)
    audio.setTrack('harbor')
    audio.unlock()
    await settle()
    const { hushed } = musicPath(loops()[0]!)
    expect(hushed.value).toBe(0.2)
    audio.setTrack('battle')
    await settle()
    expect(musicPath(loops()[2]!).hushed).toBe(hushed)
    expect(hushed.calls).toEqual([])
    fake.context.currentTime = 3
    audio.hush(1, 0.5)
    expect(hushed.last![0]).toBe('ramp')
    expect(hushed.last![1]).toBeCloseTo(1)
    expect(hushed.last![2]).toBeCloseTo(3.5)
  })

  it('hushes and ducks independently', async () => {
    const audio = await playing('harbor')
    const { duck, hushed } = musicPath(loops()[0]!)
    audio.hush(-1, 0)
    expect(hushed.last![1]).toBeCloseTo(0)
    expect(duck.calls).toEqual([])
    const planned = hushed.calls.length
    audio.jingle('ancient')
    await settle()
    expect(duck.last![1]).toBe(1)
    expect(hushed.calls).toHaveLength(planned)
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
