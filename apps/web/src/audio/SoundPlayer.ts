import { RANK, rankOf, type Rank } from './mix.ts'
import type { SoundName } from './names.ts'

export interface PlayOptions {
  /** Playback rate, 1 is the written pitch. */
  pitch?: number
  /** Milliseconds to wait. */
  delay?: number
  /** Share of the usual loudness. */
  level?: number
  /** -1 is left, 1 is right. */
  pan?: number
}

/** One sounding clip. */
export interface Voice {
  /** Fades out over `fade` seconds. Safe to repeat. */
  stop(fade?: number): void
}

/** A sound that goes round until it is stopped. */
export interface Loop {
  /** 1 is as written, 0 is standing still. */
  pace(share: number): void
  stop(): void
}

export const SILENT: Voice = { stop: () => undefined }

interface Sounding extends Voice {
  rank: Rank
  at: number
}

export interface Start {
  rank: Rank
  rate?: number
  level?: number
  pan?: number
  /** Context time. */
  at?: number
  onStop?: () => void
}

const AT_ONCE = 12
const REPEAT_GUARD = 0.03
const RELEASE = 0.12
const FOLLOW = 0.2
// a slow one is lower, never a growl
const SLOWEST = 0.62
const FASTEST = 1.35
const FULL_AT = 0.5
const STOP_FADE = 0.08
const GIVE_WAY = 0.05
// anything shorter clicks
export const SHORTEST_FADE = 0.005
// small sounds that start together share the room
const TOGETHER = 0.12
const SHARE = 0.75
const UNDER_A_MOMENT = 0.5

// natural variety for repeated sounds
const LOOSE: Partial<Record<SoundName, number>> = {
  hit: 0.05, step: 0.09, miss: 0.05, page: 0.05, charmShake: 0.04, click: 0.02,
  hover: 0.03, press: 0.03, resist: 0.05, defeatCrumble: 0.05, defeatTopple: 0.05,
  blowGraze: 0.07, blowSolid: 0.06, blowHeavy: 0.05, blowCrush: 0.04, ward: 0.03, guardChip: 0.06, swingLight: 0.08, swingHeavy: 0.06,
  strikeTide: 0.07, strikeEmber: 0.07, strikeBloom: 0.05, strikeGale: 0.08, strikeStone: 0.07, strikeSpark: 0.09, strikeFrost: 0.05, strikeVenom: 0.07, strikeGloom: 0.05, strikeLumen: 0.03,
  stepHop: 0.12, stepTrot: 0.1, stepGlide: 0.1, stepHeavy: 0.08, munch: 0.08, pet: 0.06, dig: 0.07, splash: 0.07, toss: 0.05,
}

/** Plays effects, and decides who gives way when there are too many. */
export class SoundPlayer {
  private readonly clips = new Map<SoundName, AudioBuffer>()
  private readonly awaited = new Map<SoundName, Set<(buffer: AudioBuffer) => void>>()
  private readonly lastPlayed = new Map<SoundName, number>()
  private readonly sounding = new Set<Sounding>()
  /** Context time until which small sounds stay below a big moment. */
  private spotlight = 0

  add(name: SoundName, buffer: AudioBuffer) {
    this.clips.set(name, buffer)
    this.awaited.get(name)?.forEach((begin) => begin(buffer))
    this.awaited.delete(name)
  }

  play(context: AudioContext, out: AudioNode, name: SoundName, { pitch = 1, delay = 0, level = 1, pan = 0 }: PlayOptions): Voice {
    const buffer = this.clips.get(name)
    if (!buffer) return SILENT
    const at = context.currentTime + Math.max(0, delay) / 1000
    if (Math.abs(at - (this.lastPlayed.get(name) ?? -1)) < REPEAT_GUARD) return SILENT
    this.lastPlayed.set(name, at)
    const rank = rankOf(name)
    return this.start(context, out, buffer, {
      rank, at, pan,
      rate: pitch * (1 + (Math.random() * 2 - 1) * (LOOSE[name] ?? 0)),
      level: level * this.modesty(rank, at),
      onStop: () => {
        if (this.lastPlayed.get(name) === at) this.lastPlayed.delete(name)
      },
    })
  }

  /** Goes round until it is stopped. One that is not rendered yet joins in later. */
  loop(context: AudioContext, out: AudioNode, name: SoundName): Loop {
    let share = 1
    let running: { source: AudioBufferSourceNode; gain: GainNode } | null = null
    const follow = (smoothing: number) => {
      if (!running) return
      const now = context.currentTime
      running.source.playbackRate.setTargetAtTime(Math.min(FASTEST, SLOWEST + (1 - SLOWEST) * share), now, smoothing)
      running.gain.gain.setTargetAtTime(Math.min(1, share / FULL_AT), now, smoothing)
    }
    const begin = (buffer: AudioBuffer) => {
      const gain = context.createGain()
      gain.connect(out)
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(gain)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
      running = { source, gain }
      if (share !== 1) follow(SHORTEST_FADE)
      source.start()
    }
    const buffer = this.clips.get(name)
    if (buffer) begin(buffer)
    else this.await(name, begin)
    return {
      pace: (wanted) => {
        if (wanted === share) return
        share = Math.max(0, wanted)
        follow(FOLLOW)
      },
      stop: () => {
        this.awaited.get(name)?.delete(begin)
        if (!running) return
        running.gain.gain.setTargetAtTime(0, context.currentTime, RELEASE)
        running.source.stop(context.currentTime + RELEASE * 5)
        running = null
      },
    }
  }

  private await(name: SoundName, begin: (buffer: AudioBuffer) => void) {
    this.awaited.set(name, (this.awaited.get(name) ?? new Set()).add(begin))
  }

  /** Has its own gain, to fade alone. */
  start(context: AudioContext, out: AudioNode, buffer: AudioBuffer, { rank, rate = 1, level = 1, pan = 0, at = context.currentTime, onStop }: Start): Voice {
    if (!this.makeRoom(rank)) return SILENT
    const gain = context.createGain()
    gain.gain.value = level
    const side = pan ? context.createStereoPanner() : null
    if (side) {
      side.pan.value = Math.min(1, Math.max(-1, pan))
      gain.connect(side).connect(out)
    } else gain.connect(out)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    source.connect(gain)
    source.start(at)
    const voice: Sounding = {
      rank,
      at,
      stop: (fade = STOP_FADE) => {
        if (!this.sounding.delete(voice)) return
        const now = context.currentTime
        const end = now + Math.max(SHORTEST_FADE, fade)
        gain.gain.setValueAtTime(level, now)
        gain.gain.linearRampToValueAtTime(0, end)
        source.stop(end)
        onStop?.()
      },
    }
    this.sounding.add(voice)
    source.onended = () => {
      this.sounding.delete(voice)
      for (const node of [source, gain, side]) node?.disconnect()
    }
    return voice
  }

  /** Everything small stays small until then. */
  shine(until: number) {
    this.spotlight = Math.max(this.spotlight, until)
  }

  dim() {
    this.spotlight = 0
  }

  private modesty(rank: Rank, at: number) {
    if (rank > RANK.plain) return 1
    const others = [...this.sounding].filter((one) => one.rank === rank && Math.abs(one.at - at) < TOGETHER).length
    return SHARE ** others * (at < this.spotlight ? UNDER_A_MOMENT : 1)
  }

  /** The oldest of the least important ones goes first. */
  private makeRoom(rank: Rank) {
    if (this.sounding.size < AT_ONCE) return true
    const least = [...this.sounding].reduce((low, one) => (one.rank < low.rank ? one : low))
    if (least.rank > rank) return false
    least.stop(GIVE_WAY)
    return true
  }
}
