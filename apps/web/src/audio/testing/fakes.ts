import { vi } from 'vitest'
import { SLEEPER_FORMS } from '../names'
import type { Job, Rendering } from '../perform'

const RATE = 100

export class FakeParam {
  value = 1
  calls: [string, number, number][] = []
  setValueAtTime(value: number, at: number) { this.calls.push(['set', value, at]) }
  linearRampToValueAtTime(value: number, at: number) { this.calls.push(['ramp', value, at]) }
  setTargetAtTime(value: number, at: number) { this.calls.push(['target', value, at]) }
  cancelScheduledValues() {}
  get last() { return this.calls.at(-1) }
}

export class FakeNode {
  targets: FakeNode[] = []
  connect(target: FakeNode) { this.targets.push(target); return target }
  disconnect() { this.targets = [] }
}

export class FakeGain extends FakeNode { gain = new FakeParam() }
export class FakePanner extends FakeNode { pan = new FakeParam() }
export class FakeFilter extends FakeNode {
  type = 'lowpass'
  frequency = new FakeParam()
  Q = new FakeParam()
}

export class FakeBuffer {
  duration: number
  numberOfChannels: number
  constructor(readonly options: { length: number; numberOfChannels: number; sampleRate: number }) {
    this.duration = options.length / options.sampleRate
    this.numberOfChannels = options.numberOfChannels
  }
  copyToChannel() {}
}

export class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null
  loop = false
  playbackRate = new FakeParam()
  onended: (() => void) | null = null
  started: number[] = []
  stopped: number | null = null
  start(...when: number[]) { this.started = when }
  stop(at: number) { this.stopped = at }
}

export class FakeContext {
  currentTime = 0
  state = 'suspended'
  destination = new FakeNode()
  nodes: FakeNode[] = []
  sources: FakeSource[] = []
  createGain() { return this.keep(new FakeGain()) }
  createBiquadFilter() { return this.keep(new FakeFilter()) }
  createStereoPanner() { return this.keep(new FakePanner()) }
  createBufferSource() {
    const source = this.keep(new FakeSource())
    this.sources.push(source)
    return source
  }
  resume = vi.fn(async () => { this.state = 'running' })
  suspend = vi.fn(async () => { this.state = 'suspended' })

  /** Nodes still wired to something. */
  get wired() { return this.nodes.filter((node) => node.targets.length).length }

  /** Moves the clock and ends every source that is over by then. */
  pass(seconds: number) {
    this.currentTime += seconds
    for (const source of this.sources) {
      const [from = 0] = source.started
      const end = Math.min(source.stopped ?? Infinity, source.loop ? Infinity : from + (source.buffer?.duration ?? 0))
      if (end > this.currentTime) continue
      source.onended?.()
      source.onended = null
    }
  }

  private keep<Node extends FakeNode>(node: Node) {
    this.nodes.push(node)
    return node
  }
}

const SECONDS: Record<Job['kind'], number> = { track: 40, jingle: 40, sound: 1, ultimate: 2, voice: 1, bed: 12, moment: 1 }

export interface FakeAudio {
  /** The last context opened, if any. */
  context: FakeContext
  contexts: number
  jobs: Job[]
}

/** Replaces web audio and the render worker for one test. */
export function fakeAudio(): FakeAudio {
  const fake = { contexts: 0, jobs: [] as Job[] } as FakeAudio
  class FakeWorker {
    onmessage: ((event: { data: { id: number; rendering: Rendering } }) => void) | null = null
    onerror = null
    postMessage({ id, job }: { id: number; job: Job }) {
      fake.jobs.push(job)
      const music = job.kind === 'track' || job.kind === 'jingle'
      const wide = music || job.kind === 'bed' || job.kind === 'ultimate'
      const samples = new Float32Array(SECONDS[job.kind] * RATE)
      const rendering = {
        rate: RATE,
        channels: wide ? [samples, samples] : [samples],
        danger: job.kind === 'track' ? samples : null,
        storm: job.kind === 'track' && (SLEEPER_FORMS as readonly string[]).includes(job.name) ? samples : null,
        beat: music ? 0.5 : 0,
        meter: 4,
      }
      queueMicrotask(() => this.onmessage?.({ data: { id, rendering } }))
    }
    terminate() {}
  }
  vi.stubGlobal('AudioContext', function () {
    fake.contexts++
    return (fake.context = new FakeContext())
  })
  vi.stubGlobal('AudioBuffer', FakeBuffer)
  vi.stubGlobal('DynamicsCompressorNode', FakeNode)
  vi.stubGlobal('Worker', FakeWorker)
  return fake
}

export function hide(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

export const LOUD = { musicVolume: 100, sfxVolume: 100, ambienceVolume: 100, muted: false }
export const settle = () => new Promise<void>((done) => setTimeout(done))
