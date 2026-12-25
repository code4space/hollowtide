import { ClipCache, cost } from './ClipCache.ts'
import { CALLS, FORMS, IDLES, type Call, type Form } from './names.ts'
import type { Job } from './perform.ts'

export interface VoiceOptions {
  /** -1 is left, 1 is right. */
  pan?: number
  volume?: number
  /** The other voice, for a Devoted friend. */
  own?: boolean
}

export type Speaker = string | { form: string; own?: boolean }

interface Speaking {
  source: AudioBufferSourceNode
  gain: GainNode
  rank: number
}

type VoiceJob = Extract<Job, { kind: 'voice' }>

const AT_ONCE = 5
// 90 s of mono at 32 kHz is 11.5 MB
const BUDGET = 90
const PREPARED = BUDGET * 0.8
const IDLE_GAP = 1.4
const IDLE_SPREAD = 2.6
const LET_GO = 0.02
// equal calls wait longer each time
const ECHO_WAIT = 0.16
const ECHO_LONGEST = 1.5
const ECHO_FORGET = 2.5

interface Manner {
  /** Higher ranks take the place of lower ones. */
  rank: number
  level: number
  /** Seconds a late render is still welcome. */
  patience: number
}
const MANNERS: Record<Call, Manner> = {
  idle: { rank: 0, level: 0.75, patience: 2 },
  sleepy: { rank: 0, level: 0.6, patience: 2 },
  curious: { rank: 1, level: 0.85, patience: 1 },
  happy: { rank: 2, level: 1, patience: 0.6 },
  grow: { rank: 3, level: 1, patience: 1 },
  skill: { rank: 3, level: 1, patience: 0.4 },
  hurt: { rank: 4, level: 0.85, patience: 0.3 },
  attack: { rank: 4, level: 1, patience: 0.3 },
  faint: { rank: 5, level: 0.95, patience: 0.5 },
}
const RESTING = 0
const LOUD = 3

const known = new Set<string>(FORMS)
const isForm = (form: string): form is Form => known.has(form)
const keyOf = ({ form, call, variant, own }: VoiceJob) => `${form} ${call}${variant} ${own}`
const clampPan = (pan: number) => Math.min(1, Math.max(-1, pan))

/** Decides who may speak, and keeps the calls of everyone on screen ready. */
export class VoicePlayer {
  private readonly cache = new ClipCache(BUDGET)
  private readonly loading = new Map<string, Promise<AudioBuffer | null>>()
  private readonly lastIdle = new Map<Form, number>()
  private readonly said = new Map<string, { at: number; streak: number }>()
  private readonly speaking = new Set<Speaking>()
  private queue: VoiceJob[] = []
  private preparing = false
  private prepared = 0
  private nextIdle = 0
  private scene = 0

  constructor(private readonly render: (job: VoiceJob) => Promise<AudioBuffer>) {}

  get count() {
    return this.speaking.size
  }

  say(context: AudioContext, out: AudioNode, form: string, call: Call, { pan = 0, volume = 1, own = false }: VoiceOptions) {
    const asked = context.currentTime
    if (!isForm(form) || !this.mayAsk(form, call, asked)) return
    const job: VoiceJob = { kind: 'voice', form, call, variant: call === 'idle' ? this.draw(form) : 0, own }
    const start = (buffer: AudioBuffer) => this.start(context, out, buffer, call, clampPan(pan), volume)
    const ready = this.cache.get(keyOf(job))
    if (ready) return start(ready)
    const { scene } = this
    void this.load(job).then((buffer) => {
      if (buffer && scene === this.scene && context.currentTime - asked <= MANNERS[call].patience) start(buffer)
    })
  }

  /** Renders the calls of these creatures one by one, the likely ones first. */
  prepare(speakers: Speaker[]) {
    const everyone = speakers.map((speaker) => (typeof speaker === 'string' ? { form: speaker } : speaker))
    const jobs = (call: Call, variant: number) =>
      everyone.flatMap(({ form, own = false }): VoiceJob[] => (isForm(form) ? [{ kind: 'voice', form, call, variant, own }] : []))
    const idles = Array.from({ length: IDLES }, (_, variant) => jobs('idle', variant))
    const others = CALLS.filter((call) => call !== 'idle').map((call) => jobs(call, 0))
    this.queue = [...idles, ...others].flat()
    this.prepared = 0
    void this.work()
  }

  /** Ends the scene: nobody speaks on, and nothing asked for turns up late. */
  quiet(now: number) {
    this.scene++
    this.queue = []
    this.nextIdle = Math.min(this.nextIdle, now + IDLE_GAP)
    for (const speaking of this.speaking) this.hush(speaking, now)
  }

  private async work() {
    if (this.preparing) return
    this.preparing = true
    for (let job = this.queue.shift(); job; job = this.queue.shift()) {
      const ready = this.cache.get(keyOf(job)) ?? (await this.load(job))
      if (ready) this.prepared += cost(ready)
      if (this.prepared > PREPARED) this.queue = []
    }
    this.preparing = false
  }

  private load(job: VoiceJob) {
    const key = keyOf(job)
    let clip = this.loading.get(key)
    if (!clip) {
      clip = this.render(job).then(
        (buffer) => {
          this.cache.add(key, buffer)
          return buffer
        },
        () => null,
      ).finally(() => this.loading.delete(key))
      this.loading.set(key, clip)
    }
    return clip
  }

  private mayAsk(form: Form, call: Call, now: number) {
    if (MANNERS[call].rank === RESTING) {
      if (now < this.nextIdle) return false
      this.nextIdle = now + MANNERS.idle.patience
      return true
    }
    const key = `${form} ${call}`
    const last = this.said.get(key)
    const since = last ? now - last.at : Infinity
    const streak = last && since < ECHO_FORGET ? last.streak + 1 : 0
    if (last && streak && since < Math.min(ECHO_LONGEST, ECHO_WAIT * 1.8 ** last.streak)) return false
    this.said.set(key, { at: now, streak })
    return true
  }

  /** Any variant but the last one. */
  private draw(form: Form) {
    const last = this.lastIdle.get(form)
    const pick = Math.floor(Math.random() * (last === undefined ? IDLES : IDLES - 1))
    const variant = last !== undefined && pick >= last ? pick + 1 : pick
    this.lastIdle.set(form, variant)
    return variant
  }

  private start(context: AudioContext, out: AudioNode, buffer: AudioBuffer, call: Call, pan: number, volume: number) {
    const now = context.currentTime
    const { rank, level } = MANNERS[call]
    if (!this.makeRoom(rank, now)) return
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * (rank === RESTING ? 0.035 : 0.015)
    const gain = context.createGain()
    gain.gain.value = level * volume
    const side = context.createStereoPanner()
    side.pan.value = pan
    source.connect(gain).connect(side).connect(out)
    const speaking: Speaking = { source, gain, rank }
    source.onended = () => {
      this.speaking.delete(speaking)
      for (const node of [source, gain, side]) node.disconnect()
    }
    this.speaking.add(speaking)
    source.start(now)
    if (rank === RESTING) this.nextIdle = now + buffer.duration + IDLE_GAP + Math.random() * IDLE_SPREAD
  }

  private makeRoom(rank: number, now: number) {
    const voices = [...this.speaking]
    if (rank === RESTING && voices.some((voice) => voice.rank >= LOUD)) return false
    if (rank >= LOUD) for (const resting of voices.filter((voice) => voice.rank === RESTING)) this.hush(resting, now)
    if (this.speaking.size < AT_ONCE) return true
    const least = voices.reduce((low, voice) => (voice.rank < low.rank ? voice : low))
    if (least.rank >= rank) return false
    this.hush(least, now)
    return true
  }

  private hush(speaking: Speaking, now: number) {
    this.speaking.delete(speaking)
    speaking.gain.gain.setTargetAtTime(0, now, LET_GO)
    speaking.source.stop(now + LET_GO * 5)
  }
}
