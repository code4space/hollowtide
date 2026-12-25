import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioManager } from './AudioManager'
import type { Job, Rendering } from './perform'

const RATE = 100
const LENGTH = 40

class FakeParam {
  value = 1
  calls: [string, number, number][] = []
  setValueAtTime(value: number, at: number) { this.calls.push(['set', value, at]) }
  linearRampToValueAtTime(value: number, at: number) { this.calls.push(['ramp', value, at]) }
  setTargetAtTime(value: number, at: number) { this.calls.push(['target', value, at]) }
  cancelScheduledValues() {}
  get last() { return this.calls.at(-1) }
}

class FakeNode {
  targets: FakeNode[] = []
  connect(target: FakeNode) { this.targets.push(target); return target }
  disconnect() {}
}

class FakeGain extends FakeNode { gain = new FakeParam() }

class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null
  loop = false
  playbackRate = new FakeParam()
  onended: (() => void) | null = null
  started: number[] = []
  stopped: number | null = null
  start(...when: number[]) { this.started = when }
  stop(at: number) { this.stopped = at }
}

class FakeBuffer {
  duration: number
  constructor(readonly options: { length: number; numberOfChannels: number; sampleRate: number }) {
    this.duration = options.length / options.sampleRate
  }
  copyToChannel() {}
}

let context: FakeContext
class FakeContext {
  currentTime = 0
  state = 'suspended'
  destination = new FakeNode()
  sources: FakeSource[] = []
  createGain() { return new FakeGain() }
  createBufferSource() {
    const source = new FakeSource()
    this.sources.push(source)
    return source
  }
  resume = vi.fn(async () => { this.state = 'running' })
  suspend = vi.fn(async () => { this.state = 'suspended' })
}

let jobs: Job[]
class FakeWorker {
  onmessage: ((event: { data: { id: number; rendering: Rendering } }) => void) | null = null
  onerror = null
  postMessage({ id, job }: { id: number; job: Job }) {
    jobs.push(job)
    const music = job.kind !== 'sound'
    const samples = new Float32Array(LENGTH * RATE)
    const rendering = { rate: RATE, channels: music ? [samples, samples] : [samples], danger: job.kind === 'track' ? samples : null, beat: music ? 0.5 : 0, meter: 4 }
    queueMicrotask(() => this.onmessage?.({ data: { id, rendering } }))
  }
  terminate() {}
}

const loud = { musicVolume: 100, sfxVolume: 100, muted: false }
const settle = () => new Promise((done) => setTimeout(done))
const tracksRendered = () => jobs.filter((job) => job.kind === 'track').map((job) => job.name)
const loops = () => context.sources.filter((source) => source.loop)

function hide(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

async function playing(name: Parameters<AudioManager['setTrack']>[0]) {
  const audio = new AudioManager()
  audio.configure(loud)
  audio.setTrack(name)
  audio.unlock()
  await settle()
  return audio
}

describe('AudioManager', () => {
  beforeEach(() => {
    jobs = []
    vi.stubGlobal('AudioContext', function () { return (context = new FakeContext()) })
    vi.stubGlobal('AudioBuffer', FakeBuffer)
    vi.stubGlobal('DynamicsCompressorNode', FakeNode)
    vi.stubGlobal('Worker', FakeWorker)
  })
  afterEach(() => hide(false))

  it('does nothing without web audio', () => {
    vi.stubGlobal('AudioContext', undefined)
    const audio = new AudioManager()
    expect(() => {
      audio.configure(loud)
      audio.setTrack('battle')
      audio.unlock()
      audio.setIntensity(1)
      audio.play('hit')
      audio.jingle('victory')
    }).not.toThrow()
    expect(jobs).toEqual([])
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
    context.currentTime = 17.5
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
    context.currentTime = 3.2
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
    const source = context.sources.at(-1)!
    expect(source.playbackRate.value).toBe(1.5)
    expect(source.started[0]).toBeCloseTo(0.25)
    const count = context.sources.length
    audio.configure({ ...loud, muted: true })
    audio.play('hit')
    audio.jingle('caught')
    await settle()
    expect(context.sources).toHaveLength(count)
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
    expect(context.suspend).toHaveBeenCalledOnce()
    context.resume.mockClear()
    hide(false)
    expect(context.resume).toHaveBeenCalledOnce()
  })

  it('renders no music while it is turned off', async () => {
    const audio = new AudioManager()
    audio.configure({ ...loud, musicVolume: 0 })
    audio.setTrack('kiln')
    audio.unlock()
    await settle()
    expect(tracksRendered()).toEqual([])
    audio.configure(loud)
    await settle()
    expect(tracksRendered()).toEqual(['kiln'])
    expect(loops()).toHaveLength(2)
  })
})
