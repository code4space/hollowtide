import { add, clamp, crush, drive, filter, gainCurve, level, noise, RATE, seconds, TAU, type Curve, type Random } from '../engine/dsp.ts'
import { CEILING, polish, shortLoudness } from '../engine/master.ts'
import { reverb } from '../engine/space.ts'
import type { Call } from '../names.ts'
import { MOODS, type Mood } from './moods.ts'
import { parse, phraseOf, type Spoken } from './phrase.ts'
import { sound } from './sources.ts'
import type { Syllable, Voice } from './voice.ts'

export const LOUDNESS = -17

/** Longest each call may take before it is hurried, in seconds. */
export const LONGEST: Record<Call, number> = {
  idle: 1.25, happy: 1.25, curious: 1.2, sleepy: 1.8, attack: 0.85, skill: 1.8, hurt: 0.7, faint: 1, grow: 1.8,
}

/** A last word takes its time. */
const LEAST: Partial<Record<Call, number>> = { faint: 0.6 }

const REST = 0.09
const GAP = 0.03
const SHORTEST = 0.12
const TOP = 9_000
// small speakers have nothing below
const BOTTOM = 125
// takes the edge off the crushed steps
const EDGE = 6_200
const TAIL = 0.35
const ROOM = { seconds: 0.9, dark: 0.45 }
const KNEE = 0.5

/** Value of an evenly spread list at a share of its length. */
function along(points: number[], share: number, stepped = false) {
  const last = points.length - 1
  if (stepped) return points[Math.min(last, Math.floor(share * points.length))]!
  const place = clamp(share, 0, 1) * last
  const index = Math.min(last, Math.floor(place))
  const from = points[index]!
  return from + ((points[index + 1] ?? from) - from) * (place - index)
}

function sway({ wobble }: Syllable, length: number, next: Random): Curve {
  if (!wobble) return () => 0
  const [rate, depth, kind = 'sway'] = wobble
  if (kind === 'trill') return (t) => ((t * rate) % 1 < 0.5 ? 0 : depth)
  if (kind === 'sway') return (t) => depth * Math.sin(TAU * rate * t)
  const jumps = Array.from({ length: Math.ceil(length * rate) + 1 }, () => (next() * 2 - 1) * depth)
  return (t) => jumps[Math.floor(t * rate)] ?? 0
}

/** Chops a sound into short pulses. */
function chop(buffer: Float32Array, [rate, depth, loose = 0]: NonNullable<Syllable['flutter']>, next: Random) {
  let place = 1
  let step = 0
  let force = 1
  for (let i = 0; i < buffer.length; i++) {
    place += step
    if (place >= 1) {
      place = 0
      step = (rate * (1 + (next() * 2 - 1) * loose * 0.7)) / RATE
      force = 1 - next() * loose * 0.8
    }
    buffer[i]! *= 1 - depth + depth * force * Math.min(1, place * 14) * (1 - place) ** 2.2
  }
}

/** Two resonances that move like an opening mouth. */
function voiced(buffer: Float32Array, throat: number, mouth: number[], length: number) {
  const open = (t: number) => throat * along(mouth, t / length)
  const lips = filter(buffer.slice(), 'band', open, 2.6)
  add(lips, filter(buffer.slice(), 'band', (t) => Math.min(6_500, open(t) * 2.3), 3), 0.4)
  return add(lips, filter(buffer, 'low', (t) => open(t) * 0.7), 0.3)
}

function say(voice: Voice, spoken: Spoken, mood: Mood, lift: number, pace: number, next: Random) {
  const syllable = voice.sounds[spoken.name]!
  const length = (syllable.length * spoken.stretch) / pace
  const out = seconds(length)
  const moving = sway(syllable, length, next)
  const base = spoken.steps + mood.pitch + (next() - 0.5) * 0.4
  const pitchOf = (offset: number): Curve => (t) => {
    const share = t / length
    const steps = along(syllable.glide, share, syllable.stepped) * mood.glide + base + offset + mood.tilt * share + lift * share ** 2 + moving(t)
    return voice.pitch * 2 ** (steps / 12)
  }
  const source = syllable.wave ?? voice.wave
  for (const note of source === 'air' ? [0] : (voice.chord ?? [0])) sound(out, source, pitchOf(note), 1, next)
  if (voice.under && !syllable.wave) sound(out, voice.under[0], pitchOf(voice.under[1]), voice.under[2], next)
  const breath = Math.min(1, (syllable.breath ?? 0) + (syllable.wave ? 0 : (voice.breath ?? 0) + mood.breath))
  if (breath) noise(out, breath, next)
  if (syllable.flutter) chop(out, syllable.flutter, next)
  const shaped = syllable.mouth && voice.throat ? voiced(out, voice.throat, syllable.mouth, length) : out
  const fall = syllable.ring ? -5.5 / length : 0
  gainCurve(shaped, (t) => along(syllable.swell, t / length) * (fall ? Math.exp(fall * t) : 1))
  soften(shaped, 0.0015, 0.004)
  return level(shaped, 0.2 * (syllable.loud ?? 1) * spoken.loud)
}

/** Takes the click off both ends. */
function soften(buffer: Float32Array, attack: number, release: number) {
  const rise = Math.min(buffer.length >> 1, Math.round(attack * RATE))
  const fall = Math.min(buffer.length >> 1, Math.round(release * RATE))
  for (let i = 0; i < rise; i++) buffer[i]! *= i / rise
  for (let i = 0; i < fall; i++) buffer[buffer.length - 1 - i]! *= i / fall
  return buffer
}

/** Start times at the written pace, and when the last sound ends. */
function plan({ sounds, gap = GAP }: Voice, beats: Spoken[][]) {
  const starts: number[] = []
  let at = 0
  let end = 0
  for (const beat of beats) {
    let step = beat.length ? 0 : REST
    starts.push(at)
    for (const { name, stretch } of beat) {
      const sound = sounds[name]
      if (!sound) throw new Error(`No syllable ${name}`)
      step = Math.max(step, (sound.step ?? sound.length + gap) * stretch)
      end = Math.max(end, at + sound.length * stretch)
    }
    at += step
  }
  return { starts, end }
}

function speak(voice: Voice, call: Call, variant: number, mood: Mood, next: Random) {
  const beats = parse(phraseOf(voice, call, variant))
  const { starts, end } = plan(voice, beats)
  const usual = Math.min((voice.pace ?? 1) * mood.pace, end / (LEAST[call] ?? SHORTEST))
  const pace = Math.max(usual, end / LONGEST[call])
  const last = beats.findLastIndex((beat) => beat.length > 0)
  const out = seconds(Math.max(SHORTEST, end / pace))
  beats.forEach((beat, i) => {
    for (const spoken of beat) add(out, say(voice, spoken, mood, i === last ? mood.lift : 0, pace, next), 1, starts[i]! / pace)
  })
  return out
}

const peakOf = (buffer: Float32Array) => buffer.reduce((most, value) => Math.max(most, Math.abs(value)), 0)

function scale(buffer: Float32Array, gain: number) {
  if (Number.isFinite(gain)) for (let i = 0; i < buffer.length; i++) buffer[i]! *= gain
  return buffer
}

/** Rounds peaks off instead of clipping them. */
function tame(buffer: Float32Array) {
  const space = CEILING - KNEE
  for (let i = 0; i < buffer.length; i++) {
    const size = Math.abs(buffer[i]!)
    if (size > KNEE) buffer[i] = Math.sign(buffer[i]!) * (KNEE + space * Math.tanh((size - KNEE) / space))
  }
  return buffer
}

function resound(dry: Float32Array, share: number) {
  const out = new Float32Array(2 * Math.ceil((dry.length + TAIL * RATE) / 2))
  out.set(dry)
  reverb(scale(out.slice(), share), [out, out], ROOM, false)
  return out
}

function finish(dry: Float32Array, voice: Voice, mood: Mood) {
  const { grit = 0, dull = TOP, bits = 6, hold = 2, room = 0, loud = 0, bottom = BOTTOM } = voice
  const top = Math.min(dull, TOP * mood.dull)
  if (top < TOP) filter(dry, 'low', top)
  filter(dry, 'high', bottom)
  scale(dry, 1 / peakOf(dry))
  if (grit + mood.grit) drive(dry, 1 + (grit + mood.grit) * 1.5)
  crush(scale(dry, 1 / peakOf(dry)), bits, hold)
  filter(dry, 'low', EDGE)
  const out = room ? resound(dry, room) : dry
  polish(out, false)
  // a second pass makes up for rounded peaks
  for (let pass = 0; pass < 2; pass++) tame(scale(out, 10 ** ((LOUDNESS + loud - shortLoudness(out)) / 20)))
  return soften(out, 0.001, room ? 0.12 : 0.006)
}

const ECHO = 0.17
const AHEAD = 0.26

function spread(mono: Float32Array, sides: NonNullable<Voice['sides']>): Float32Array[] {
  if (sides === 'across') {
    const share = (i: number) => (i / mono.length) * (Math.PI / 2)
    return [mono.map((value, i) => value * Math.cos(share(i))), mono.map((value, i) => value * Math.sin(share(i)))]
  }
  const late = Math.round((sides === 'twice' ? ECHO : AHEAD) * RATE)
  const [near, far] = [new Float32Array(mono.length + late), new Float32Array(mono.length + late)]
  if (sides === 'twice') {
    near.set(mono)
    far.set(mono, late)
  } else {
    near.set(mono, late)
    far.set(mono, late)
    add(far, filter(mono.slice(), 'low', 1_400), 0.6)
  }
  return [near, far]
}

export function renderCall(voice: Voice, call: Call, variant: number, next: Random): Float32Array[] {
  const mood = MOODS[call]
  const mono = finish(speak(voice, call, variant, mood, next), voice, mood)
  return voice.sides ? spread(mono, voice.sides) : [mono]
}
