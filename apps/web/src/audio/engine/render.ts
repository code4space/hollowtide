import { decibels, frequency, gainCurve, hash, random, RATE } from './dsp.ts'
import { limit, loudness, polish } from './master.ts'
import { compile, type Song, type Voice } from './notation.ts'
import { echo, reverb, type Stereo } from './space.ts'

export interface Rendered {
  rate: number
  /** Seconds per counted beat. */
  beat: number
  meter: number
  gain: number
  /** Stereo base layer. */
  base: Stereo
  /** Mono danger layer of the same length. */
  danger: Float32Array | null
  /** Mono, and only ever on top of danger. */
  storm: Float32Array | null
}

interface Options {
  loop?: boolean
  /** Renders these voices alone. */
  only?: string[]
  /** Fixed gain instead of loudness matching. */
  gain?: number
}

const LOUDNESS = -18
// room for a jingle to ring out
const TAIL = 2.2
const FADE = 0.5
const CENTER = Math.SQRT1_2
const DEFAULT_ROOM = { seconds: 1.8, dark: 0.4 }

interface Bus {
  dry: Stereo
  room: Float32Array
  echo: Float32Array | null
}

/** Adds a note to two buses, wrapping past the loop end. */
function mix(note: Float32Array, start: number, loop: boolean, one: Float32Array, gainOne: number, two: Float32Array, gainTwo: number) {
  let from = 0
  let at = start
  while (from < note.length) {
    const count = Math.min(note.length - from, one.length - at)
    for (let i = 0; i < count; i++) {
      const value = note[from + i]!
      one[at + i]! += value * gainOne
      two[at + i]! += value * gainTwo
    }
    if (!loop) return
    from += count
    at = 0
  }
}

const OCTAVES = [-3, -2, -1, 0, 1, 2, 3]
const ENDLESS_WIDTH = 9

/** Endless voices sound in every octave and fade at both ends. */
function octaves({ endless: center }: Voice, midi: number) {
  if (center === undefined) return [{ midi, share: 1 }]
  return OCTAVES.map((octave) => midi + octave * 12)
    .map((pitch) => ({ midi: pitch, share: Math.exp(-(((pitch - center) / ENDLESS_WIDTH) ** 2)) }))
    .filter(({ share }) => share > 0.06)
}

/** Beats to seconds, with late offbeats when swung. */
function clock({ bpm, swing = 0 }: Song) {
  return (at: number) => {
    const whole = Math.floor(at + 1e-6)
    const part = at - whole
    return ((whole + (part < 0.5 ? part * (1 + swing) : part + swing * (1 - part))) * 60) / bpm
  }
}

/** Renders each distinct note once per variant. */
function noteCache(song: Song) {
  const notes = new Map<string, Float32Array>()
  return (name: string, { sound }: Voice, midi: number, gate: number, variant: number) => {
    const length = sound.rings ? 0 : Math.round(gate * 100) / 100
    const key = `${name}|${midi}|${length}|${variant}`
    let note = notes.get(key)
    if (!note) {
      note = sound.play({ freq: frequency(midi), gate: length, random: random(hash(song.name + key)) })
      notes.set(key, note)
    }
    return note
  }
}

export function renderSong(song: Song, { loop = true, only, gain: fixed }: Options = {}): Rendered {
  const score = compile(song)
  const beat = 60 / song.bpm
  const frames = 2 * Math.round(((score.beats * beat + (loop ? 0 : song.tail ?? TAIL)) * RATE) / 2)
  const lane = () => new Float32Array(frames)
  const base: Bus = { dry: [lane(), lane()], room: lane(), echo: lane() }
  const layerOf = (kind: 'danger' | 'storm'): Bus | null => {
    if (!Object.values(song.voices).some((voice) => voice[kind])) return null
    const mono = lane()
    return { dry: [mono, mono], room: lane(), echo: null }
  }
  const [danger, storm] = [layerOf('danger'), layerOf('storm')]
  const time = clock(song)
  const take = noteCache(song)

  for (const [name, voice] of Object.entries(song.voices)) {
    if (only && !only.includes(name)) continue
    const { room = 0, echo: repeats = 0, pan = 0, gate: share = 0.94 } = voice
    const { dry: [left, right], room: roomBus, echo: echoBus } = voice.storm ? storm! : voice.danger ? danger! : base
    const loose = random(hash(song.name + name))
    const angle = ((pan + 1) * Math.PI) / 4
    let count = 0
    for (const note of score.notes) {
      if (note.voice !== name) continue
      const drift = note.start ? (loose() - 0.5) * 0.006 : 0
      const touch = 1 + (loose() - 0.5) * 0.14
      const start = Math.round((time(note.start) + drift) * RATE) % frames
      const gate = Math.max(0.03, note.beats * beat * share)
      const variant = count++ % 2
      for (const pitch of octaves(voice, note.midi)) {
        const gain = decibels(voice.gain) * note.velocity * touch * pitch.share
        const sample = take(name, voice, pitch.midi, gate, variant)
        if (voice.danger || voice.storm) mix(sample, start, loop, left, gain * CENTER, roomBus, gain * room)
        else if (voice.wide) {
          mix(sample, start, loop, left, gain * CENTER, roomBus, gain * room * CENTER)
          mix(take(name, voice, pitch.midi, gate, 1 - variant), start, loop, right, gain * CENTER, roomBus, gain * room * CENTER)
        } else {
          mix(sample, start, loop, left, gain * Math.cos(angle), right, gain * Math.sin(angle))
          if (echoBus && (room || repeats)) mix(sample, start, loop, roomBus, gain * room, echoBus, gain * repeats)
        }
      }
    }
  }

  if (song.echo && base.echo) echo(base.echo, base.dry, song.echo.beats * beat, song.echo.feedback, loop, base.room)
  const layers = [danger, storm].filter((bus) => bus !== null)
  for (const bus of [base, ...layers]) reverb(bus.room, bus.dry, song.room ?? DEFAULT_ROOM, loop)

  const monos = layers.map(({ dry }) => dry[0])
  const channels = [...base.dry, ...monos]
  for (const channel of channels) polish(channel, loop)
  const gain = fixed ?? decibels(LOUDNESS + (song.level ?? 0) - loudness(base.dry))
  if (Number.isFinite(gain)) for (const channel of channels) for (let i = 0; i < frames; i++) channel[i]! *= gain
  limit(base.dry, monos, loop)
  if (!loop) for (const channel of channels) gainCurve(channel, (t) => Math.min(1, Math.max(0, frames / RATE - t) / FADE))

  return { rate: RATE, beat, meter: song.meter, gain, base: base.dry, danger: danger && danger.dry[0], storm: storm && storm.dry[0] }
}
