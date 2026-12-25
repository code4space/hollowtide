import { Fader } from './Fader.ts'
import { JINGLES, SOUNDS, type JingleName, type ScoreName, type SoundName } from './names.ts'
import type { Job, Rendering } from './perform.ts'
import { Renderer } from './Renderer.ts'

export type { ScoreName as TrackName, JingleName, SoundName }

export interface PlayOptions {
  /** Playback rate, 1 is the written pitch. */
  pitch?: number
  /** Milliseconds to wait. */
  delay?: number
}

interface Clip {
  buffer: AudioBuffer
  danger: AudioBuffer | null
  beat: number
  meter: number
}

interface Playback {
  name: ScoreName
  clip: Clip
  sources: AudioBufferSourceNode[]
  fader: Fader
  danger: GainNode | null
  /** Context time of the first sample of the loop. */
  origin: number
}

const CROSSFADE = 1.2
const MUSIC_GAIN = 0.62
const SFX_GAIN = 1
const DUCKED = 0.14
// jingle tail left after music returns
const RING_OUT = 1.8
const CACHED_TRACKS = 2
const REPEAT_GUARD = 0.03
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const

// places pick up where they stopped
const PLACES = new Set<ScoreName>(['harbor', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater', 'tower'])

// natural variety for repeated sounds
const LOOSE: Partial<Record<SoundName, number>> = { hit: 0.05, step: 0.09, miss: 0.05, page: 0.05, charmShake: 0.04, click: 0.02 }

const taper = (percent: number) => Math.min(1, Math.max(0, percent / 100)) ** 1.5
const supported = () => typeof window !== 'undefined' && typeof window.AudioContext === 'function' && typeof AudioBuffer === 'function'

function toBuffer(channels: Float32Array[], rate: number) {
  const buffer = new AudioBuffer({ length: channels[0]!.length, numberOfChannels: channels.length, sampleRate: rate })
  channels.forEach((channel, i) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, i))
  return buffer
}

const toClip = ({ channels, danger, rate, beat, meter }: Rendering): Clip => ({
  buffer: toBuffer(channels, rate),
  danger: danger && toBuffer([danger], rate),
  beat,
  meter,
})

export class AudioManager {
  private context: AudioContext | null = null
  private musicBus: GainNode | null = null
  private duck: GainNode | null = null
  private sfxBus: GainNode | null = null

  private readonly renderer = new Renderer()
  private readonly tracks = new Map<ScoreName, Clip>()
  private readonly sounds = new Map<SoundName, Clip>()
  private readonly jingles = new Map<JingleName, Promise<Clip>>()
  private readonly failed = new Set<ScoreName>()
  private readonly places = new Map<ScoreName, number>()
  private readonly lastPlayed = new Map<SoundName, number>()

  private wanted: ScoreName | null = null
  private playing: Playback | null = null
  private upNext: ScoreName | null = null
  private loading = false
  private warm = false
  private intensity: 0 | 1 = 0
  private ringing: { source: AudioBufferSourceNode; gain: GainNode } | null = null

  private musicVolume = 60
  private sfxVolume = 50
  private muted = false

  /** Call from a user gesture. */
  unlock() {
    if (this.context || !supported()) return
    const context = new AudioContext()
    this.context = context
    const limiter = new DynamicsCompressorNode(context, { threshold: -8, knee: 8, ratio: 12, attack: 0.003, release: 0.2 })
    limiter.connect(context.destination)
    this.sfxBus = context.createGain()
    this.sfxBus.connect(limiter)
    this.duck = context.createGain()
    this.duck.connect(limiter)
    this.musicBus = context.createGain()
    this.musicBus.connect(this.duck)
    this.applyVolumes(0)
    this.keepAwake(context)
    this.sync()
  }

  configure({ musicVolume, sfxVolume, muted }: { musicVolume: number; sfxVolume: number; muted: boolean }) {
    this.musicVolume = musicVolume
    this.sfxVolume = sfxVolume
    this.muted = muted
    this.applyVolumes(0.03)
    this.sync()
  }

  /** The old track plays on until the new one is ready. */
  setTrack(name: ScoreName | null) {
    if (name === this.wanted) return
    this.wanted = name
    if (!name) this.stopMusic()
    this.sync()
  }

  /** Renders a track ahead of time. */
  prepare(name: ScoreName) {
    if (this.tracks.has(name)) return
    this.upNext = name
    this.sync()
  }

  /** Stays set across tracks until changed. */
  setIntensity(intensity: 0 | 1) {
    if (intensity === this.intensity) return
    this.intensity = intensity
    if (!this.context || !this.playing?.danger) return
    const { danger, clip, origin } = this.playing
    const now = this.context.currentTime
    const beats = Math.max(0, Math.ceil((now + 0.02 - origin) / clip.beat))
    danger.gain.cancelScheduledValues(now)
    danger.gain.setTargetAtTime(intensity, Math.max(now, origin + beats * clip.beat), intensity ? 0.06 : 0.35)
  }

  play(name: SoundName, { pitch = 1, delay = 0 }: PlayOptions = {}) {
    const clip = this.sounds.get(name)
    if (!clip || !this.context || !this.sfxBus || !this.hasSfx() || document.hidden) return
    const at = this.context.currentTime + Math.max(0, delay) / 1000
    if (Math.abs(at - (this.lastPlayed.get(name) ?? -1)) < REPEAT_GUARD) return
    this.lastPlayed.set(name, at)
    const source = this.context.createBufferSource()
    source.buffer = clip.buffer
    source.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * (LOOSE[name] ?? 0))
    source.connect(this.sfxBus)
    source.start(at)
  }

  /** Ducks the music for the length of a short theme. */
  jingle(name: JingleName) {
    if (!this.context || !this.hasSfx()) return
    void this.loadJingle(name).then((clip) => this.ring(clip), () => undefined)
  }

  private hasMusic = () => !this.muted && this.musicVolume > 0
  private hasSfx = () => !this.muted && this.sfxVolume > 0

  private applyVolumes(smoothing: number) {
    if (!this.context) return
    const now = this.context.currentTime
    const set = (bus: GainNode | null, level: number) => {
      if (smoothing) bus?.gain.setTargetAtTime(level, now, smoothing)
      else if (bus) bus.gain.value = level
    }
    set(this.musicBus, this.muted ? 0 : taper(this.musicVolume) * MUSIC_GAIN)
    set(this.sfxBus, this.muted ? 0 : taper(this.sfxVolume) * SFX_GAIN)
  }

  /** Silent while hidden, and retries when a gesture did not count. */
  private keepAwake(context: AudioContext) {
    const resume = () => {
      if (!document.hidden) void context.resume().catch(() => undefined)
    }
    const settle = () => {
      if (context.state !== 'running') return resume()
      for (const gesture of GESTURES) window.removeEventListener(gesture, settle)
    }
    for (const gesture of GESTURES) window.addEventListener(gesture, settle)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void context.suspend().catch(() => undefined)
      else resume()
    })
    resume()
  }

  /** Moves towards the wanted track, one render at a time. */
  private sync() {
    if (!supported()) return
    this.warmUp()
    if (!this.hasMusic()) return
    const { wanted, upNext } = this
    const clip = wanted && this.tracks.get(wanted)
    if (clip && this.context && wanted !== this.playing?.name) this.startMusic(wanted, clip)
    const missing = [wanted, upNext].find((name) => name && !this.tracks.has(name) && !this.failed.has(name))
    if (missing) void this.load(missing)
  }

  private async load(name: ScoreName) {
    if (this.loading) return
    this.loading = true
    try {
      const clip = toClip(await this.renderer.render({ kind: 'track', name }))
      for (const old of this.tracks.keys()) {
        if (this.tracks.size < CACHED_TRACKS) break
        if (old !== this.playing?.name && old !== this.wanted) this.tracks.delete(old)
      }
      this.tracks.set(name, clip)
    } catch {
      this.failed.add(name)
    }
    if (name === this.upNext) this.upNext = null
    this.loading = false
    this.sync()
  }

  private warmUp() {
    if (this.warm || this.muted) return
    this.warm = true
    for (const name of SOUNDS) {
      const job: Job = { kind: 'sound', name }
      this.renderer.render(job).then((rendering) => this.sounds.set(name, toClip(rendering)), () => undefined)
    }
    if (this.wanted && this.hasMusic()) void this.load(this.wanted)
    for (const name of JINGLES) this.loadJingle(name).catch(() => undefined)
  }

  private loadJingle(name: JingleName) {
    let clip = this.jingles.get(name)
    if (!clip) {
      clip = this.renderer.render({ kind: 'jingle', name }).then(toClip)
      this.jingles.set(name, clip)
    }
    return clip
  }

  private startMusic(name: ScoreName, clip: Clip) {
    const context = this.context!
    this.stopMusic()
    this.tracks.delete(name)
    this.tracks.set(name, clip)
    const fader = new Fader(context, 0)
    fader.node.connect(this.musicBus!)
    const at = context.currentTime + 0.03
    const offset = this.places.get(name) ?? 0
    const start = (buffer: AudioBuffer, target: AudioNode) => {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(target)
      source.start(at, offset)
      return source
    }
    const sources = [start(clip.buffer, fader.node)]
    let danger: GainNode | null = null
    if (clip.danger) {
      danger = context.createGain()
      danger.gain.value = this.intensity
      danger.connect(fader.node)
      sources.push(start(clip.danger, danger))
    }
    fader.fadeTo(1, CROSSFADE)
    this.playing = { name, clip, sources, fader, danger, origin: at - offset }
  }

  private stopMusic() {
    if (!this.playing || !this.context) return
    const { name, clip, sources, fader, origin } = this.playing
    this.playing = null
    const now = this.context.currentTime
    if (PLACES.has(name)) {
      const phrase = clip.beat * clip.meter * 4
      const position = Math.max(0, now - origin) % clip.buffer.duration
      this.places.set(name, Math.floor(position / phrase) * phrase)
    }
    fader.fadeTo(0, CROSSFADE)
    for (const source of sources) source.stop(now + CROSSFADE + 0.1)
    sources[0]!.onended = () => fader.node.disconnect()
  }

  private ring(clip: Clip) {
    const { context, duck, sfxBus } = this
    if (!context || !duck || !sfxBus || !this.hasSfx() || document.hidden) return
    const now = context.currentTime
    if (this.ringing) {
      this.ringing.gain.gain.setTargetAtTime(0, now, 0.05)
      this.ringing.source.stop(now + 0.4)
    }
    const gain = context.createGain()
    gain.connect(sfxBus)
    const source = context.createBufferSource()
    source.buffer = clip.buffer
    source.connect(gain)
    source.start(now + 0.05)
    source.onended = () => gain.disconnect()
    this.ringing = { source, gain }
    duck.gain.cancelScheduledValues(now)
    duck.gain.setTargetAtTime(DUCKED, now, 0.06)
    duck.gain.setTargetAtTime(1, now + Math.max(0.5, clip.buffer.duration - RING_OUT), 0.45)
  }
}

export const audio = new AudioManager()
