import { AmbiencePlayer } from './AmbiencePlayer.ts'
import { Curtain } from './Curtain.ts'
import { Fader } from './Fader.ts'
import { JINGLES, PARTS, SOUNDS, type Call, type GamePart, type JingleName, type Place, type ScoreName, type SoundName, type Tide } from './names.ts'
import { RANK } from './mix.ts'
import type { Job, Rendering } from './perform.ts'
import { Renderer } from './Renderer.ts'
import { SHORTEST_FADE, SILENT, SoundPlayer, type Loop, type PlayOptions, type Voice } from './SoundPlayer.ts'
import { beatsOf, type Part } from './sounds/ultimates/beats.ts'
import { UltimatePlayer } from './UltimatePlayer.ts'
import { VoicePlayer, type Speaker, type VoiceOptions } from './VoicePlayer.ts'

export type { ScoreName as TrackName, Call, GamePart, JingleName, Loop, Part, Place, PlayOptions, SoundName, Speaker, Tide, Voice, VoiceOptions }

export interface Mix {
  /** Percent. */
  musicVolume: number
  sfxVolume: number
  ambienceVolume: number
  muted: boolean
}

/** How much of a song plays: its base, danger on top, and the storm of a Sleeper on top of both. */
export type Intensity = 0 | 1 | 2

interface Clip {
  buffer: AudioBuffer
  /** On top of it, each only with the ones before. */
  layers: AudioBuffer[]
  beat: number
  meter: number
}

interface Playback {
  name: ScoreName
  clip: Clip
  sources: AudioBufferSourceNode[]
  fader: Fader
  layers: GainNode[]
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
// a screen change is not a goodbye
const LINGER = 300
const JINGLE_HANDOVER = 0.25
// pace of music after a stopped jingle
const MUSIC_RETURN = 0.15
// how far an ultimate closes the curtain
const HUSHED_RISE = 0.12
const HUSHED_STRIKE = 0.18
// a rise nobody strikes after
const WAITING = 0.6
const STRIKE_HELD = 0.55
const CURTAIN_RETURN = 0.7
const EARLY_RETURN = 0.3
const HANDOVER = 0.06
const DUCK_IN = 0.08
const DUCK_OUT = 0.5
const SLOW_IN = 0.14
const SLOW_OUT = 0.5
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const

// places pick up where they stopped
const PLACES = new Set<ScoreName>(['harbor', 'cove', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater', 'tower', 'stair', 'orrery'])

/** Asked for while nothing can sound. */
export const STILL: Loop = { pace: () => undefined, stop: () => undefined }
const partsWith = (name: SoundName | JingleName) => (Object.keys(PARTS) as GamePart[]).filter((part) => (PARTS[part] as readonly string[]).includes(name))
const isEverywhere = (name: SoundName | JingleName) => partsWith(name).length === 0

const taper = (percent: number) => Math.min(1, Math.max(0, percent / 100)) ** 1.5
const supported = () => typeof window !== 'undefined' && typeof window.AudioContext === 'function' && typeof AudioBuffer === 'function'

function toBuffer(channels: Float32Array[], rate: number) {
  const buffer = new AudioBuffer({ length: channels[0]!.length, numberOfChannels: channels.length, sampleRate: rate })
  channels.forEach((channel, i) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, i))
  return buffer
}

const toClip = ({ channels, danger, storm, rate, beat, meter }: Rendering): Clip => ({
  buffer: toBuffer(channels, rate),
  layers: [danger, storm].filter((layer) => layer !== null).map((layer) => toBuffer([layer], rate)),
  beat,
  meter,
})

export class AudioManager {
  private context: AudioContext | null = null
  private musicBus: GainNode | null = null
  private themeDuck: GainNode | null = null
  private hushed: Fader | null = null
  private curtain: Curtain | null = null
  private sfxBus: GainNode | null = null
  private ambienceBus: GainNode | null = null

  private readonly renderer = new Renderer()
  // short sounds must not wait for songs
  private readonly quickRenderer = new Renderer()
  private readonly voices = new VoicePlayer(async (job) => toClip(await this.quickRenderer.render(job)).buffer)
  private readonly ultimates = new UltimatePlayer(async (job) => toClip(await this.quickRenderer.render(job)).buffer)
  private readonly effects = new SoundPlayer()
  private readonly ambience = new AmbiencePlayer(async (job) => {
    const renderer = job.kind === 'bed' ? this.renderer : this.quickRenderer
    return toClip(await renderer.render(job)).buffer
  })
  private readonly tracks = new Map<ScoreName, Clip>()
  private readonly jingles = new Map<JingleName, Promise<Clip>>()
  private readonly failed = new Set<ScoreName>()
  private readonly places = new Map<ScoreName, number>()

  private wanted: ScoreName | null = null
  private playing: Playback | null = null
  private upNext: ScoreName | null = null
  private loading = false
  private warm = false
  private readonly parts = new Set<GamePart>()
  private readonly asked = new Set<SoundName>()
  private intensity: Intensity = 0
  private ringing: Voice | null = null
  private rising: Voice | null = null
  private slowUntil = 0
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
    this.curtain = new Curtain(context)
    this.hushed.node.connect(this.curtain.input)
    this.curtain.output.connect(limiter)
    this.themeDuck = context.createGain()
    this.themeDuck.connect(this.hushed.node)
    this.musicBus = context.createGain()
    this.musicBus.connect(this.themeDuck)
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
  setIntensity(intensity: Intensity) {
    if (intensity === this.intensity) return
    this.intensity = intensity
    if (!this.context || !this.playing) return
    const { layers, clip, origin } = this.playing
    const now = this.context.currentTime
    const beats = Math.max(0, Math.ceil((now + 0.02 - origin) / clip.beat))
    layers.forEach(({ gain }, i) => {
      const level = this.levelOf(i)
      gain.cancelScheduledValues(now)
      gain.setTargetAtTime(level, Math.max(now, origin + beats * clip.beat), level ? 0.06 : 0.35)
    })
  }

  private levelOf = (layer: number) => (this.intensity > layer ? 1 : 0)

  /** Holds the music at a share of its volume. */
  hush(level: number, seconds = 0.4) {
    this.hushLevel = Math.min(1, Math.max(0, level))
    this.hushed?.fadeTo(this.hushLevel, Math.max(SHORTEST_FADE, seconds))
  }

  /** Softer and duller music for a while. It returns by itself, or when stopped. */
  duck(amount = 0.6, seconds = 1): Voice {
    const open = 1 - Math.min(1, Math.max(0, amount))
    return this.draw([DUCK_IN, open], [seconds, open], [DUCK_OUT, 1])
  }

  /** The music drags as if time did, for the last blow. Catches up by itself. */
  slow(seconds = 0.9, pace = 0.5) {
    const { context, playing } = this
    if (!context || !playing) return
    const now = context.currentTime
    if (now < this.slowUntil) return
    const back = now + SLOW_IN + seconds
    this.slowUntil = back + SLOW_OUT
    for (const { playbackRate } of playing.sources) {
      playbackRate.setValueAtTime(1, now)
      playbackRate.linearRampToValueAtTime(pace, now + SLOW_IN)
      playbackRate.setValueAtTime(pace, back)
      playbackRate.linearRampToValueAtTime(1, back + SLOW_OUT)
    }
    // the loop is this much behind afterwards
    playing.origin += (1 - pace) * (SLOW_IN / 2 + seconds + SLOW_OUT / 2)
    this.draw([SLOW_IN, 0.4], [seconds, 0.45], [SLOW_OUT, 1])
  }

  /** Milliseconds until a sound that is asked for now can be heard. */
  get latency(): number {
    const { context } = this
    return context ? (context.outputLatency || context.baseLatency || 0) * 1000 : 0
  }

  play(name: SoundName, options: PlayOptions = {}): Voice {
    const { context, sfxBus } = this
    if (!context || !sfxBus || !this.hasSfx() || document.hidden) return SILENT
    this.prepareAround(name)
    return this.effects.play(context, sfxBus, name, options)
  }

  /** Loops an effect until the returned function is called. */
  hold(name: SoundName): () => void {
    return this.loop(name).stop
  }

  /** Loops an effect that can go faster and slower, like a wheel. */
  loop(name: SoundName): Loop {
    const { context, sfxBus } = this
    if (!context || !sfxBus || !this.hasSfx() || document.hidden) return STILL
    this.prepareAround(name)
    return this.effects.loop(context, sfxBus, name)
  }

  /** Renders the ultimates of a battle ahead of time, six at most. */
  prepareUltimates(ids: string[]) {
    if (supported() && this.hasSfx()) this.ultimates.prepare(ids)
  }

  /**
   * One half of an ultimate, and the music makes way for it. `ultimateBeats` says when the strike is due.
   * An ultimate that is unknown or not ready yet sounds plain, but on time.
   */
  playUltimate(id: string, part: Part, options: PlayOptions = {}): Voice {
    const { context, sfxBus } = this
    if (!context || !sfxBus || document.hidden) return SILENT
    const clip = this.ultimates.get(id, part)
    const wait = Math.max(0, options.delay ?? 0) / 1000
    const music = this.makeWay(part, wait, clip?.duration ?? 1.2, beatsOf(id).rise)
    // one that comes later lets the rise end by itself
    if (part === 'strike' && !wait) this.rising?.stop(HANDOVER)
    if (!clip) this.ultimates.prepare([id], true)
    if (!this.hasSfx()) return music
    const { pitch, level, pan } = options
    const at = context.currentTime + wait
    const sound = clip
      ? this.effects.start(context, sfxBus, clip, { rank: RANK.moment, at, rate: pitch, level, pan })
      : this.effects.play(context, sfxBus, part === 'rise' ? 'ultRise' : 'ultStrike', options)
    this.effects.shine(at + (clip?.duration ?? 1))
    const voice: Voice = {
      stop: (fade) => {
        sound.stop(fade)
        music.stop()
        this.effects.dim()
      },
    }
    this.rising = part === 'rise' ? sound : null
    return voice
  }

  /** Lets a creature speak. Quietly refuses when it is not its turn. */
  voice(form: string, call: Call, options: VoiceOptions = {}) {
    const { context, sfxBus } = this
    if (!context || !sfxBus || context.state !== 'running' || !this.hasSfx() || document.hidden) return
    this.voices.say(context, sfxBus, form, call, options)
  }

  /** Renders everything that belongs to catching. Call where somebody can be caught. */
  prepareCatching() {
    this.prepareFor('catching')
  }

  /** Renders what is only heard in one part of the game. Call when its screen opens. */
  prepareFor(part: GamePart) {
    if (this.parts.has(part)) return
    this.parts.add(part)
    if (this.warm) this.warmUpPart(part)
  }

  // Some sounds are shared by two parts
  private prepareAround(name: SoundName) {
    const parts = partsWith(name)
    if (parts[0] && !parts.some((part) => this.parts.has(part))) this.prepareFor(parts[0])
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

  private makeWay(part: Part, wait: number, length: number, rise: number) {
    if (part === 'strike') return this.draw([wait, HUSHED_RISE], [HANDOVER, HUSHED_STRIKE], [length * STRIKE_HELD, HUSHED_STRIKE], [CURTAIN_RETURN, 1])
    const still = this.curtain?.openAt(this.context!.currentTime) ?? 1
    return this.draw([wait, still], [rise, HUSHED_RISE], [WAITING, HUSHED_RISE], [CURTAIN_RETURN, 1])
  }

  /** Moves the curtain. Stopping opens it, unless somebody else has moved it since. */
  private draw(...moves: [seconds: number, open: number][]): Voice {
    const { curtain } = this
    if (!curtain || document.hidden) return SILENT
    const plan = curtain.move(...moves)
    return { stop: () => { if (curtain.plan === plan) curtain.move([EARLY_RETURN, 1]) } }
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
      const clip = toClip(await this.renderer.render({ kind: 'track', name }, { urgent: true }))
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
    this.renderSounds(SOUNDS.filter(isEverywhere))
    if (this.wanted && this.hasMusic()) void this.load(this.wanted)
    this.renderJingles(JINGLES.filter(isEverywhere))
    for (const part of this.parts) this.warmUpPart(part)
  }

  private warmUpPart(part: GamePart) {
    const names = new Set<string>(PARTS[part])
    // Its screen is open already
    this.renderSounds(SOUNDS.filter((name) => names.has(name)), true)
    this.renderJingles(JINGLES.filter((name) => names.has(name)), true)
  }

  private renderJingles(names: readonly JingleName[], urgent = false) {
    for (const name of names) this.loadJingle(name, urgent).catch(() => undefined)
  }

  private renderSounds(names: readonly SoundName[], urgent = false) {
    for (const name of names) {
      if (this.asked.has(name)) continue
      this.asked.add(name)
      const job: Job = { kind: 'sound', name }
      this.quickRenderer.render(job, { urgent }).then((rendering) => this.effects.add(name, toClip(rendering).buffer), () => undefined)
    }
  }

  private loadJingle(name: JingleName, urgent = true) {
    let clip = this.jingles.get(name)
    if (!clip) {
      clip = this.renderer.render({ kind: 'jingle', name }, { urgent }).then(toClip)
      this.jingles.set(name, clip)
    }
    return clip
  }

  private startMusic(name: ScoreName, clip: Clip) {
    const context = this.context!
    this.stopMusic()
    this.slowUntil = 0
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
    const layers = clip.layers.map((buffer, i) => {
      const layer = context.createGain()
      layer.gain.value = this.levelOf(i)
      layer.connect(fader.node)
      sources.push(start(buffer, layer))
      return layer
    })
    fader.fadeTo(1, CROSSFADE)
    this.playing = { name, clip, sources, fader, layers, origin: at - offset }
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

  private ring(clip: Clip): Voice {
    const { context, themeDuck: duck, sfxBus } = this
    if (!context || !duck || !sfxBus || !this.hasSfx() || document.hidden) return SILENT
    this.ringing?.stop(JINGLE_HANDOVER)
    const now = context.currentTime
    const voice = this.effects.start(context, sfxBus, clip.buffer, {
      rank: RANK.moment, at: now + 0.05, onStop: () => { if (this.ringing === voice) this.releaseDuck() },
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
    this.themeDuck!.gain.cancelScheduledValues(now)
    this.themeDuck!.gain.setTargetAtTime(1, now, MUSIC_RETURN)
  }
}

/** Seconds of the rise, and when the blows of the strike land. Works for unknown ones too. */
export const ultimateBeats = beatsOf

export const audio = new AudioManager()
