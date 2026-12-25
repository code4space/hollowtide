import { AmbiencePlayer } from './AmbiencePlayer.ts'
import { Fader } from './Fader.ts'
import { JINGLES, SOUNDS, type Call, type JingleName, type Place, type ScoreName, type SoundName, type Tide } from './names.ts'
import type { Job, Rendering } from './perform.ts'
import { Renderer } from './Renderer.ts'
import { VoicePlayer, type Speaker, type VoiceOptions } from './VoicePlayer.ts'

export type { ScoreName as TrackName, Call, JingleName, Place, SoundName, Speaker, Tide, VoiceOptions }

export interface Mix {
  /** Percent. */
  musicVolume: number
  sfxVolume: number
  ambienceVolume: number
  muted: boolean
}

export interface PlayOptions {
  /** Playback rate, 1 is the written pitch. */
  pitch?: number
  /** Milliseconds to wait. */
  delay?: number
  /** Share of the usual loudness. */
  level?: number
}

/** One sounding clip. */
export interface Voice {
  /** Fades out over `fade` seconds. Safe to repeat. */
  stop(fade?: number): void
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
const AMBIENCE_GAIN = 0.55
const DUCKED = 0.14
// jingle tail left after music returns
const RING_OUT = 1.8
const CACHED_TRACKS = 2
const REPEAT_GUARD = 0.03
// a screen change is not a goodbye
const LINGER = 300
const RELEASE = 0.12
const STOP_FADE = 0.08
// anything shorter clicks
const SHORTEST_FADE = 0.005
const JINGLE_HANDOVER = 0.25
// pace of music after a stopped jingle
const MUSIC_RETURN = 0.15
const SILENT: Voice = { stop: () => undefined }
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const

// places pick up where they stopped
const PLACES = new Set<ScoreName>(['harbor', 'cove', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater', 'tower'])

// natural variety for repeated sounds
const LOOSE: Partial<Record<SoundName, number>> = {
  hit: 0.05, step: 0.09, miss: 0.05, page: 0.05, charmShake: 0.04, click: 0.02,
  stepHop: 0.12, stepTrot: 0.1, stepGlide: 0.1, stepHeavy: 0.08, munch: 0.08, pet: 0.06, dig: 0.07, splash: 0.07, toss: 0.05,
}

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
  private hushed: Fader | null = null
  private sfxBus: GainNode | null = null
  private ambienceBus: GainNode | null = null

  private readonly renderer = new Renderer()
  // short sounds must not wait for songs
  private readonly quickRenderer = new Renderer()
  private readonly voices = new VoicePlayer(async (job) => toClip(await this.quickRenderer.render(job)).buffer)
  private readonly ambience = new AmbiencePlayer(async (job) => {
    const renderer = job.kind === 'bed' ? this.renderer : this.quickRenderer
    return toClip(await renderer.render(job)).buffer
  })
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
  private ringing: Voice | null = null
  private scene = 0
  private hushLevel = 1

  private musicVolume = 60
  private sfxVolume = 50
  private ambienceVolume = 60
  private muted = false
  private visits = 0

  /** Call from a user gesture. */
  unlock() {
    if (this.context || !supported()) return
    const context = new AudioContext()
    this.context = context
    const limiter = new DynamicsCompressorNode(context, { threshold: -8, knee: 8, ratio: 12, attack: 0.003, release: 0.2 })
    limiter.connect(context.destination)
    this.sfxBus = context.createGain()
    this.sfxBus.connect(limiter)
    this.hushed = new Fader(context, this.hushLevel)
    this.hushed.node.connect(limiter)
    this.duck = context.createGain()
    this.duck.connect(this.hushed.node)
    this.musicBus = context.createGain()
    this.musicBus.connect(this.duck)
    this.ambienceBus = context.createGain()
    this.ambienceBus.connect(limiter)
    this.applyVolumes(0)
    this.ambience.open(context, this.ambienceBus)
    this.keepAwake(context)
    this.sync()
  }

  configure({ musicVolume, sfxVolume, ambienceVolume, muted }: Mix) {
    this.musicVolume = musicVolume
    this.sfxVolume = sfxVolume
    this.ambienceVolume = ambienceVolume
    this.muted = muted
    this.applyVolumes(0.03)
    if (!this.hasSfx()) this.quietVoices()
    this.ambience.enable(!muted && ambienceVolume > 0)
    this.sync()
  }

  /** The old track plays on until the new one is ready. */
  setTrack(name: ScoreName | null) {
    if (name === this.wanted) return
    this.wanted = name
    if (!name) this.stopMusic()
    else this.endJingle()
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

  /** Holds the music at a share of its volume. */
  hush(level: number, seconds = 0.4) {
    this.hushLevel = Math.min(1, Math.max(0, level))
    this.hushed?.fadeTo(this.hushLevel, Math.max(SHORTEST_FADE, seconds))
  }

  play(name: SoundName, { pitch = 1, delay = 0, level = 1 }: PlayOptions = {}): Voice {
    const clip = this.sounds.get(name)
    if (!clip || !this.context || !this.hasSfx() || document.hidden) return SILENT
    const at = this.context.currentTime + Math.max(0, delay) / 1000
    if (Math.abs(at - (this.lastPlayed.get(name) ?? -1)) < REPEAT_GUARD) return SILENT
    this.lastPlayed.set(name, at)
    const rate = pitch * (1 + (Math.random() * 2 - 1) * (LOOSE[name] ?? 0))
    return this.sounding(clip.buffer, { at, rate, level }, () => {
      if (this.lastPlayed.get(name) === at) this.lastPlayed.delete(name)
    })
  }

  /** Loops an effect until the returned function is called. */
  hold(name: SoundName): () => void {
    const clip = this.sounds.get(name)
    const { context, sfxBus } = this
    if (!clip || !context || !sfxBus || !this.hasSfx() || document.hidden) return () => undefined
    const gain = context.createGain()
    gain.connect(sfxBus)
    const source = context.createBufferSource()
    source.buffer = clip.buffer
    source.loop = true
    source.connect(gain)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
    }
    source.start()
    return () => {
      gain.gain.setTargetAtTime(0, context.currentTime, RELEASE)
      source.stop(context.currentTime + RELEASE * 5)
    }
  }

  /** Lets a creature speak. Quietly refuses when it is not its turn. */
  voice(form: string, call: Call, options: VoiceOptions = {}) {
    const { context, sfxBus } = this
    if (!context || !sfxBus || context.state !== 'running' || !this.hasSfx() || document.hidden) return
    this.voices.say(context, sfxBus, form, call, options)
  }

  /** Renders the calls of everyone on screen ahead of time. */
  prepareVoices(speakers: Speaker[]) {
    if (supported() && this.hasSfx()) this.voices.prepare(speakers)
  }

  /** Call when the scene changes. */
  quietVoices() {
    this.voices.quiet(this.context?.currentTime ?? 0)
  }

  /** Fades to the air of a place. Returns a function that leaves it again. */
  visit(place: Place | null, tide: Tide | null = null) {
    const visit = ++this.visits
    if (supported()) this.ambience.go(place ? [place, ...(tide ? [tide] : [])] : [])
    return () => {
      setTimeout(() => {
        if (visit === this.visits) this.ambience.go([])
      }, LINGER)
    }
  }

  /** Ducks the music for the length of a short theme. */
  jingle(name: JingleName): Voice {
    if (!this.context || !this.hasSfx()) return SILENT
    let voice: Voice | null = null
    let stopped = false
    const { scene } = this
    void this.loadJingle(name).then((clip) => {
      if (!stopped && scene === this.scene) voice = this.ring(clip)
    }, () => undefined)
    return {
      stop: (fade) => {
        stopped = true
        voice?.stop(fade)
      },
    }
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
    set(this.ambienceBus, this.muted ? 0 : taper(this.ambienceVolume) * AMBIENCE_GAIN)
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
      if (!document.hidden) return resume()
      this.quietVoices()
      void context.suspend().catch(() => undefined)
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
      this.quickRenderer.render(job).then((rendering) => this.sounds.set(name, toClip(rendering)), () => undefined)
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

  /** Has its own gain, to fade alone. */
  private sounding(buffer: AudioBuffer, { at, rate, level }: { at: number; rate: number; level: number }, onStop: () => void): Voice {
    const context = this.context!
    const gain = context.createGain()
    gain.gain.value = level
    gain.connect(this.sfxBus!)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    source.connect(gain)
    source.start(at)
    let over = false
    source.onended = () => {
      over = true
      source.disconnect()
      gain.disconnect()
    }
    return {
      stop: (fade = STOP_FADE) => {
        if (over) return
        over = true
        const now = context.currentTime
        const end = now + Math.max(SHORTEST_FADE, fade)
        gain.gain.setValueAtTime(level, now)
        gain.gain.linearRampToValueAtTime(0, end)
        source.stop(end)
        onStop()
      },
    }
  }

  private ring(clip: Clip): Voice {
    const { context, duck } = this
    if (!context || !duck || !this.hasSfx() || document.hidden) return SILENT
    this.ringing?.stop(JINGLE_HANDOVER)
    const now = context.currentTime
    const voice = this.sounding(clip.buffer, { at: now + 0.05, rate: 1, level: 1 }, () => {
      if (this.ringing === voice) this.releaseDuck()
    })
    this.ringing = voice
    duck.gain.cancelScheduledValues(now)
    duck.gain.setTargetAtTime(DUCKED, now, 0.06)
    duck.gain.setTargetAtTime(1, now + Math.max(0.5, clip.buffer.duration - RING_OUT), 0.45)
    return voice
  }

  // A theme belongs to the screen it began on
  private endJingle() {
    this.scene += 1
    this.ringing?.stop(JINGLE_HANDOVER)
  }

  private releaseDuck() {
    this.ringing = null
    const now = this.context!.currentTime
    this.duck!.gain.cancelScheduledValues(now)
    this.duck!.gain.setTargetAtTime(1, now, MUSIC_RETURN)
  }
}

export const audio = new AudioManager()
