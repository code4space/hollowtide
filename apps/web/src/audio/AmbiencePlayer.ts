import { HAPPENINGS, type Happening } from './ambience/happenings.ts'
import { ClipCache } from './ClipCache.ts'
import { Fader } from './Fader.ts'
import type { MomentName, Scene } from './names.ts'
import type { Job } from './perform.ts'

type AmbienceJob = Extract<Job, { kind: 'bed' | 'moment' }>

interface Stage {
  context: AudioContext
  out: AudioNode
}

interface Playing extends Stage {
  fader: Fader
  sources: AudioBufferSourceNode[]
  timer: ReturnType<typeof setTimeout> | undefined
}

const FADE = 2.4
const SHORTEST_WAIT = 1.5
const LOOPS = [0, 1] as const
// three places, at half the usual rate
const BED_BUDGET = 140
const MOMENT_BUDGET = 40

const between = (low: number, high: number) => low + Math.random() * (high - low)

/** Picks what happens next, and after how many seconds. */
export function nextHappening(list: Happening[]) {
  const total = list.reduce((sum, { every }) => sum + 1 / every, 0)
  let dice = Math.random() * total
  const happening = list.find(({ every }) => (dice -= 1 / every) < 0) ?? list.at(-1)!
  const wait = Math.min(3, -Math.log(1 - Math.random())) / total
  return { happening, wait: Math.max(SHORTEST_WAIT, wait) }
}

/** Plays the air of a place, with the tide of the day on top. */
export class AmbiencePlayer {
  private stage: Stage | null = null
  private on = false
  private wanted: Scene[] = []
  private readonly playing = new Map<Scene, Playing>()
  private readonly loading = new Set<Scene>()
  private readonly beds = new ClipCache(BED_BUDGET)
  private readonly moments = new ClipCache(MOMENT_BUDGET)

  constructor(private readonly render: (job: AmbienceJob) => Promise<AudioBuffer>) {}

  open(context: AudioContext, out: AudioNode) {
    this.stage = { context, out }
    this.sync()
  }

  enable(on: boolean) {
    if (on === this.on) return
    this.on = on
    this.sync()
  }

  go(scenes: Scene[]) {
    this.wanted = scenes
    this.sync()
  }

  private sync() {
    const heard = this.on ? this.wanted : []
    for (const scene of this.playing.keys()) if (!heard.includes(scene)) this.leave(scene)
    if (!this.stage) return
    for (const scene of heard) if (!this.playing.has(scene)) void this.enter(scene)
  }

  private async enter(scene: Scene) {
    if (this.loading.has(scene)) return
    this.loading.add(scene)
    const loops = await Promise.all(LOOPS.map((part) => this.clip(this.beds, `${scene}${part}`, { kind: 'bed', name: scene, part })))
    this.loading.delete(scene)
    const [near, far] = loops
    if (!near || !far || !this.stage || !this.on || !this.wanted.includes(scene) || this.playing.has(scene)) return
    this.begin(scene, [near, far], this.stage)
  }

  private begin(scene: Scene, loops: AudioBuffer[], { context, out }: Stage) {
    const fader = new Fader(context, 0)
    fader.node.connect(out)
    const sources = loops.map((buffer) => {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.playbackRate.value = between(0.97, 1.03)
      source.connect(fader.node)
      source.start(context.currentTime, between(0, buffer.duration))
      return source
    })
    fader.fadeTo(1, FADE)
    const playing: Playing = { context, out, fader, sources, timer: undefined }
    this.playing.set(scene, playing)
    this.wait(scene, playing)
  }

  private leave(scene: Scene) {
    const { context, fader, sources, timer } = this.playing.get(scene)!
    this.playing.delete(scene)
    clearTimeout(timer)
    fader.fadeTo(0, FADE)
    for (const source of sources) {
      source.stop(context.currentTime + FADE + 0.1)
      source.onended = () => source.disconnect()
    }
    sources[0]!.onended = () => {
      sources[0]!.disconnect()
      fader.node.disconnect()
    }
  }

  private wait(scene: Scene, playing: Playing) {
    const { happening, wait } = nextHappening(HAPPENINGS[scene])
    playing.timer = setTimeout(() => {
      void this.happen(happening, playing)
      this.wait(scene, playing)
    }, wait * 1000)
  }

  private async happen({ name, volume }: Happening, playing: Playing) {
    const { context, fader } = playing
    const quiet = () => document.hidden || context.state !== 'running'
    if (quiet()) return
    const buffer = await this.moment(name)
    if (!buffer || quiet() || ![...this.playing.values()].includes(playing)) return
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = between(0.92, 1.08)
    const gain = context.createGain()
    gain.gain.value = volume * between(0.45, 1)
    const side = context.createStereoPanner()
    side.pan.value = between(-0.8, 0.8)
    source.connect(gain).connect(side).connect(fader.node)
    source.onended = () => {
      for (const node of [source, gain, side]) node.disconnect()
    }
    source.start()
  }

  private moment(name: MomentName) {
    return this.clip(this.moments, name, { kind: 'moment', name })
  }

  private async clip(cache: ClipCache, key: string, job: AmbienceJob) {
    const ready = cache.get(key)
    if (ready) return ready
    try {
      const buffer = await this.render(job)
      cache.add(key, buffer)
      return buffer
    } catch {
      return null
    }
  }
}
