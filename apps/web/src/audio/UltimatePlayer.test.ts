import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AudioManager, ultimateBeats } from './AudioManager'
import type { Job } from './perform'
import { fakeAudio, FakeFilter, hide, LOUD, settle, type FakeAudio, type FakeGain, type FakeSource } from './testing/fakes'

let fake: FakeAudio
const rendered = () => fake.jobs.filter((job): job is Extract<Job, { kind: 'ultimate' }> => job.kind === 'ultimate')
const effects = () => fake.context.sources.filter((source) => !source.loop)
const music = () => fake.context.sources.filter((source) => source.loop)
const curtain = () => {
  const filter = fake.context.nodes.find((node) => node instanceof FakeFilter)!
  return { cutoff: filter.frequency, level: (filter.targets[0] as FakeGain).gain }
}
const everyone = ['underOath', 'highC', 'whaleFall', 'lightsOut', 'burnItAll', 'lastBell', 'goodNightAll']

/** Value a fake parameter has been told to have at a time. */
function planned({ calls }: { calls: [string, number, number][] }, time: number) {
  const next = calls.findIndex(([, , at]) => at > time)
  if (next < 0) return calls.at(-1)![1]
  const [, from, start] = calls[Math.max(0, next - 1)]!
  const [, to, end] = calls[next]!
  return end === start ? to : from + ((to - from) * (time - start)) / (end - start)
}

async function awake(mix = LOUD) {
  const audio = new AudioManager()
  audio.configure(mix)
  audio.setTrack('battle')
  audio.unlock()
  await settle()
  return audio
}

async function ready() {
  const audio = await awake()
  audio.prepareUltimates(['highC'])
  await settle()
  return audio
}

describe('ultimates', () => {
  beforeEach(() => { fake = fakeAudio() })
  afterEach(() => hide(false))

  it('renders both parts once, for six at most, and nothing it does not know', async () => {
    const audio = await awake()
    audio.prepareUltimates(['highC', 'highC', 'nonsense'])
    await settle()
    expect(rendered()).toEqual([{ kind: 'ultimate', id: 'highC', part: 'rise' }, { kind: 'ultimate', id: 'highC', part: 'strike' }])
    audio.prepareUltimates(everyone)
    await settle()
    expect(new Set(rendered().map(({ id }) => id)).size).toBe(6)
    expect(rendered()).toHaveLength(12)
  })

  it('plays a prepared one in stereo, on time', async () => {
    const audio = await ready()
    audio.playUltimate('highC', 'rise')
    audio.playUltimate('highC', 'strike', { delay: 750 })
    const [rise, strike] = effects()
    expect(rise!.buffer!.numberOfChannels).toBe(2)
    expect(rise!.stopped).toBeNull()
    expect(strike!.started[0]).toBeCloseTo(0.75)
  })

  it('cuts the rise short when the strike comes early', async () => {
    const audio = await ready()
    audio.playUltimate('highC', 'rise')
    fake.context.currentTime = 0.2
    audio.playUltimate('highC', 'strike')
    expect(effects()[0]!.stopped).toBeCloseTo(0.26)
  })

  it('sounds plain for one that is unknown or not ready, and has it the next time', async () => {
    const audio = await awake()
    audio.playUltimate('nonsense', 'strike')
    audio.playUltimate('whaleFall', 'rise')
    expect(effects().map((source) => source.buffer!.numberOfChannels)).toEqual([1, 1])
    await settle()
    fake.context.pass(3)
    audio.playUltimate('whaleFall', 'rise')
    expect(effects().at(-1)!.buffer!.numberOfChannels).toBe(2)
    expect(ultimateBeats('nonsense')).toEqual({ rise: 0.7, blows: [0] })
  })

  it('closes the curtain on the music, and opens it again without a strike', async () => {
    const audio = await ready()
    audio.playUltimate('highC', 'rise')
    const { cutoff, level } = curtain()
    expect(planned(level, 0)).toBeCloseTo(1)
    expect(planned(level, 0.75)).toBeLessThan(0.5)
    expect(planned(cutoff, 0.75)).toBeLessThan(800)
    expect(planned(level, 3)).toBeCloseTo(1)
    expect(planned(cutoff, 3)).toBeGreaterThan(17_000)
  })

  it('never lets the music jump, however the plan changes', async () => {
    const audio = await ready()
    const steps = [() => audio.playUltimate('highC', 'rise'), () => audio.playUltimate('highC', 'strike'), () => audio.duck(1, 0.1), () => audio.slow(), () => audio.duck(0)]
    const { level } = curtain()
    steps.forEach((step, i) => {
      const now = 0.31 * (i + 1)
      const before = level.calls.length ? planned(level, now) : 1
      fake.context.currentTime = now
      level.calls = []
      step()
      expect(level.calls[0]![0]).toBe('set')
      expect(level.calls[0]![1]).toBeCloseTo(before, 1)
      level.calls.slice(1).forEach(([kind, value, at], n) => {
        const [, last, since] = level.calls[n]!
        expect(kind).toBe('ramp')
        expect(Math.abs(value - last)).toBeLessThan(0.7)
        expect(at).toBeGreaterThan(since)
      })
    })
  })

  it('gives the music back when the player skips', async () => {
    const audio = await ready()
    const voice = audio.playUltimate('highC', 'strike')
    fake.context.currentTime = 0.4
    voice.stop()
    expect(effects()[0]!.stopped).toBeCloseTo(0.48)
    expect(curtain().level.last![1]).toBeCloseTo(1)
    expect(curtain().level.last![2]).toBeCloseTo(0.7)
    const plans = curtain().level.calls.length
    voice.stop()
    audio.duck(0.5, 1)
    voice.stop()
    expect(curtain().level.calls.length).toBeGreaterThan(plans)
    expect(curtain().level.last![2]).toBeCloseTo(0.4 + 0.08 + 1 + 0.5)
  })

  it('moves the music even with effects off, and plays nothing', async () => {
    const audio = await awake({ ...LOUD, sfxVolume: 0 })
    audio.prepareUltimates(['highC'])
    audio.playUltimate('highC', 'rise')
    await settle()
    expect(effects()).toEqual([])
    expect(planned(curtain().level, 0.75)).toBeLessThan(0.5)
  })

  it('stays out of the way while hidden, before the first gesture and without music', async () => {
    const early = new AudioManager()
    early.configure(LOUD)
    expect(() => {
      early.playUltimate('highC', 'rise').stop()
      early.duck().stop()
      early.slow()
    }).not.toThrow()
    const audio = await awake({ ...LOUD, musicVolume: 0 })
    audio.slow()
    audio.playUltimate('highC', 'rise')
    expect(effects()).toHaveLength(1)
    hide(true)
    audio.playUltimate('highC', 'strike').stop()
    audio.duck().stop()
    expect(effects()).toHaveLength(1)
  })
})

describe('slow motion', () => {
  beforeEach(() => { fake = fakeAudio() })

  it('drags both layers alike and brings them back to pace', async () => {
    const audio = await awake()
    fake.context.currentTime = 2
    audio.slow(1, 0.5)
    const [base, danger] = music()
    expect(danger!.playbackRate.calls).toEqual(base!.playbackRate.calls)
    expect(planned(base!.playbackRate, 2.5)).toBeCloseTo(0.5)
    expect(planned(base!.playbackRate, 9)).toBe(1)
    const calls = base!.playbackRate.calls.length
    audio.slow()
    expect(base!.playbackRate.calls).toHaveLength(calls)
  })

  it('still finds the beat afterwards', async () => {
    const audio = await awake()
    fake.context.currentTime = 2
    audio.slow(1, 0.5)
    fake.context.currentTime = 6.1
    audio.setIntensity(1)
    const gain = (music()[1]!.targets[0] as FakeGain).gain
    const lost = 0.5 * (0.07 + 1 + 0.25)
    expect(((gain.last![2] - 0.03 - lost) % 0.5 + 0.5) % 0.5).toBeCloseTo(0, 1)
  })
})

describe('a crowded fight', () => {
  beforeEach(() => { fake = fakeAudio() })
  const levels = () => effects().map((source: FakeSource) => (source.targets[0] as FakeGain).gain.value)
  const notes = ['buff', 'debuff', 'status', 'barrier', 'heal', 'resist', 'miss', 'resolve', 'summonAct', 'summonOut', 'sortTurn'] as const

  it('makes notes that start together share the room', async () => {
    const audio = await awake()
    audio.play('buff')
    audio.play('barrier')
    audio.play('crit')
    audio.play('status', { delay: 500 })
    expect(levels().map((level) => level.toFixed(2))).toEqual(['1.00', '0.75', '1.00', '1.00'])
  })

  it('never plays more than twelve at once, and drops the least of them', async () => {
    const audio = await awake()
    notes.forEach((name) => audio.play(name))
    audio.play('hover')
    audio.play('crit')
    expect(effects()).toHaveLength(13)
    const stopped = effects().filter((source) => source.stopped !== null)
    expect(stopped).toEqual([effects()[11]])
    audio.play('chain2')
    expect(effects()[0]!.stopped).not.toBeNull()
  })

  it('keeps hits below an ultimate while it sounds', async () => {
    const audio = await ready()
    audio.playUltimate('highC', 'strike')
    audio.play('hit')
    audio.play('crit')
    expect(levels()).toEqual([1, 0.5, 1])
    fake.context.pass(3)
    audio.play('hit')
    expect((effects().at(-1)!.targets[0] as FakeGain).gain.value).toBe(1)
  })
})
