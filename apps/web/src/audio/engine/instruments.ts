import {
  add, clamp, drive, envelope, filter, gainCurve, level, noise, osc, RATE, ring, seconds, TAU,
  type Curve, type Random, type Shape, type Wave,
} from './dsp.ts'

export interface Note {
  freq: number
  gate: number
  random: Random
}

export interface Instrument {
  /** Rings on by itself, so note length is ignored. */
  rings?: boolean
  play: (note: Note) => Float32Array
}

const ease = (x: number) => clamp(x, 0, 1) ** 2 * (3 - 2 * clamp(x, 0, 1))
const cents = (value: number) => 2 ** (value / 1200)

const vibrato = (depth: number, rate: number, wait: number, phase: number): Curve => (t) =>
  1 + depth * 0.000578 * ease((t - wait) / 0.35) * Math.sin(TAU * (rate * t + phase))

/** Partials are [ratio, gain, seconds to fade at 440 Hz]. */
type Partial = readonly [number, number, number]

const MUSIC_BOX: Partial[] = [[1, 1, 2.6], [2, 0.3, 1.6], [3.01, 0.3, 0.9], [5.42, 0.24, 0.26], [8.9, 0.12, 0.09]]
const bellPartials = (tierce: number): Partial[] => [
  [0.5, 0.55, 7], [1, 0.8, 5], [tierce, 0.5, 3.6], [1.5, 0.28, 2.8], [2, 0.7, 3.2], [2.51, 0.2, 1.6],
  [2.67, 0.2, 1.5], [3.01, 0.25, 1.4], [4.1, 0.16, 0.9], [5.43, 0.1, 0.5],
]
const HANDBELL: Partial[] = [[1, 1, 3], [2.0, 0.4, 1.8], [3, 0.3, 1.1], [4.2, 0.2, 0.6], [5.4, 0.14, 0.3]]
const MARIMBA: Partial[] = [[1, 1, 0.75], [3.93, 0.36, 0.28], [9.2, 0.16, 0.08]]
const CHIME: Partial[] = [[1, 1, 1.2], [2.76, 0.4, 0.7], [5.4, 0.18, 0.3], [8.2, 0.06, 0.12]]
const CELESTA: Partial[] = [[1, 1, 1.5], [2, 0.12, 0.9], [4, 0.4, 0.5], [7.1, 0.12, 0.14]]
const SLATE: Partial[] = [[1, 1, 0.9], [2.76, 0.5, 0.42], [5.4, 0.35, 0.16], [8.9, 0.14, 0.06]]
const ANVIL: Partial[] = [[1, 0.6, 0.5], [1.52, 0.5, 0.42], [2.41, 0.7, 0.4], [3.36, 0.4, 0.26], [4.63, 0.4, 0.2], [6.18, 0.24, 0.12]]

const struck = (partials: Partial[], ringing = 1, knock = 0): Instrument => ({
  rings: true,
  play: ({ freq, random }) => {
    const stretch = ringing * clamp((440 / freq) ** 0.45, 0.35, 2.2)
    const out = seconds(Math.min(7, Math.max(...partials.map((partial) => partial[2])) * stretch))
    for (const [ratio, gain, fade] of partials) {
      const beat = 1 + (random() - 0.5) * 0.0012
      ring(out, freq * ratio * beat, gain, fade * stretch)
      if (ratio <= 2 && fade > 2.5) ring(out, freq * ratio * beat * 1.0014, gain * 0.35, fade * stretch * 0.8)
    }
    if (knock) add(out, filter(envelope(noise(seconds(0.03), knock, random), 0.002, { attack: 0.0005, release: 0.02 }), 'low', 2600))
    return level(envelope(out, out.length / RATE - 0.05, { attack: 0.002, release: 0.2 }))
  },
})

export const musicBox = () => struck(MUSIC_BOX, 1, 0.12)
/** Church bells carry a minor third; 1.25 makes it major. */
export const towerBell = (ringing = 1, tierce = 1.19) => struck(bellPartials(tierce), ringing, 0.5)
export const handBell = (ringing = 1) => struck(HANDBELL, ringing)
export const marimba = (ringing = 1) => struck(MARIMBA, ringing, 0.35)
export const chime = (ringing = 1) => struck(CHIME, ringing)
export const celesta = (ringing = 1) => struck(CELESTA, ringing, 0.08)
/** Bars of ringing stone. */
export const slate = (ringing = 1) => struck(SLATE, ringing, 0.5)
export const anvil = (ringing = 1) => struck(ANVIL, ringing, 0.7)

interface PluckTone {
  bright?: number
  fade?: number
  release?: number
}

/** Karplus-Strong string. */
export const pluck = ({ bright = 0.5, fade = 1.6, release = 0.18 }: PluckTone = {}): Instrument => ({
  play: ({ freq, gate, random }) => {
    const out = seconds(gate + release)
    const period = RATE / freq
    const smooth = 0.5 - bright * 0.42
    const whole = Math.floor(period - smooth - 0.1)
    const part = period - smooth - whole
    const tune = (1 - part) / (1 + part)
    const line = new Float32Array(whole)
    noise(line, 1, random)
    filter(line, 'low', 900 + bright * 6000)
    const pick = Math.max(1, Math.round(whole * 0.22))
    const shape = line.slice()
    for (let i = 0; i < whole; i++) line[i] = shape[i]! - 0.8 * shape[(i + whole - pick) % whole]!
    let mean = 0
    for (const value of line) mean += value / whole
    for (let i = 0; i < whole; i++) line[i]! -= mean

    const loss = 10 ** ((-3 * period) / (RATE * fade * clamp((330 / freq) ** 0.35, 0.5, 1.8)))
    let at = 0
    let previous = 0
    let passed = 0
    let output = 0
    for (let i = 0; i < out.length; i++) {
      const value = line[at]!
      const damped = loss * ((1 - smooth) * value + smooth * previous)
      previous = value
      output = tune * (damped - output) + passed
      passed = damped
      line[at] = output
      at = at + 1 === whole ? 0 : at + 1
      out[i] = value
    }
    return level(envelope(out, gate, { attack: 0.001, release }))
  },
})

interface Blend {
  wave: Wave
  gain: number
  detune?: number
  octave?: number
}

interface Tone {
  blend: Blend[]
  shape: Shape
  /** Filter in Hz as [start, peak, settled]. */
  open: readonly [number, number, number]
  sweep?: number
  track?: number
  resonance?: number
  vibrato?: readonly [cents: number, rate: number, wait: number]
  scoop?: number
  breath?: number
  tremble?: number
  grit?: number
}

const tone = (spec: Tone): Instrument => ({
  play: ({ freq, gate, random }) => {
    const { shape, open, sweep = 0.1, track = 0.4, resonance = 0.75, scoop = 0, breath = 0, tremble = 0 } = spec
    const out = seconds(gate + shape.release)
    const sway = spec.vibrato && vibrato(spec.vibrato[0], spec.vibrato[1] * (0.95 + random() * 0.1), spec.vibrato[2], random())
    const slide = scoop ? (t: number) => cents(-scoop * Math.exp(-t / 0.03)) : undefined
    const bend = sway && slide ? (t: number) => sway(t) * slide(t) : (sway ?? slide)
    for (const { wave, gain, detune = 0, octave = 0 } of spec.blend) {
      osc(out, wave, freq * 2 ** octave * cents(detune), gain, random(), bend)
    }
    const scale = (freq / 262) ** track
    const [start, peak, settled] = open
    const rise = Math.max(0.004, shape.attack)
    filter(out, 'low', (t) => {
      const height = t < rise ? start + (peak - start) * (t / rise) : settled + (peak - settled) * Math.exp(-(t - rise) / sweep)
      return Math.min(9000, height * scale)
    }, resonance)
    if (breath) add(out, filter(noise(seconds(gate + shape.release), breath, random), 'band', Math.min(7000, freq * 3), 1.2))
    if (tremble) gainCurve(out, (t) => 0.6 + 0.4 * Math.sin(TAU * tremble * t))
    if (spec.grit) drive(out, spec.grit)
    return level(envelope(out, gate, shape))
  },
})

export const pad = (warmth = 1100, attack = 0.7): Instrument => tone({
  blend: [{ wave: 'saw', gain: 0.45, detune: -4 }, { wave: 'saw', gain: 0.45, detune: 3 }, { wave: 'triangle', gain: 0.8 }],
  shape: { attack, release: 1.3 },
  open: [warmth * 0.5, warmth, warmth * 0.8],
  sweep: 1.5,
  vibrato: [4, 4.2, 0.6],
})

export const drone = (attack = 1.8, release = 2.6): Instrument => tone({
  blend: [{ wave: 'sine', gain: 0.8 }, { wave: 'triangle', gain: 0.7, detune: 3 }, { wave: 'saw', gain: 0.16, detune: -4 }],
  shape: { attack, release },
  open: [300, 520, 420],
  sweep: 2,
})

export const glass = (attack = 0.28): Instrument => tone({
  blend: [{ wave: 'sine', gain: 1 }, { wave: 'sine', gain: 0.3, octave: 1, detune: 3 }, { wave: 'sine', gain: 0.2, octave: 2 }, { wave: 'sine', gain: 0.07, octave: 3 }, { wave: 'sine', gain: 0.4, detune: 5 }],
  shape: { attack, release: 1.4 },
  open: [6000, 7000, 7000],
  vibrato: [5, 4.6, 0.7],
  breath: 0.03,
})

export const flute = (breath = 0.1): Instrument => tone({
  blend: [{ wave: 'sine', gain: 1 }, { wave: 'saw', gain: 0.4 }, { wave: 'sine', gain: 0.3, octave: 1 }, { wave: 'sine', gain: 0.1, octave: 2 }],
  shape: { attack: 0.06, decay: 0.25, sustain: 0.85, release: 0.16 },
  open: [1500, 3400, 2700],
  vibrato: [14, 5.1, 0.28],
  scoop: 22,
  breath,
})

export const reed = (attack = 0.045): Instrument => tone({
  blend: [{ wave: 'pulse', gain: 0.5, detune: -5 }, { wave: 'pulse', gain: 0.5, detune: 6 }, { wave: 'triangle', gain: 0.5 }],
  shape: { attack, decay: 0.3, sustain: 0.82, release: 0.12 },
  open: [1200, 3000, 2500],
  sweep: 0.3,
  vibrato: [6, 5.4, 0.4],
})

export const lead = (bright = 3200): Instrument => tone({
  blend: [{ wave: 'pulse', gain: 0.6 }, { wave: 'saw', gain: 0.35, detune: 7 }, { wave: 'square', gain: 0.25, detune: -4 }],
  shape: { attack: 0.008, decay: 0.18, sustain: 0.72, release: 0.09 },
  open: [bright * 0.7, bright, bright * 0.7],
  sweep: 0.16,
  vibrato: [16, 5.8, 0.2],
  scoop: 30,
})

export const brass = (bright = 2200): Instrument => tone({
  blend: [{ wave: 'saw', gain: 0.5, detune: -6 }, { wave: 'saw', gain: 0.5, detune: 5 }, { wave: 'square', gain: 0.2 }],
  shape: { attack: 0.055, decay: 0.3, sustain: 0.8, release: 0.16 },
  open: [350, bright, bright * 0.62],
  sweep: 0.28,
  vibrato: [7, 5, 0.4],
  scoop: 35,
})

export const bass = (bright = 900): Instrument => tone({
  blend: [{ wave: 'sine', gain: 0.8 }, { wave: 'saw', gain: 0.45 }, { wave: 'square', gain: 0.2, detune: 4 }],
  shape: { attack: 0.006, decay: 0.16, sustain: 0.6, release: 0.06 },
  open: [bright * 0.6, bright, bright * 0.4],
  sweep: 0.09,
  track: 0.2,
  resonance: 1.1,
  grit: 1.2,
})

/** Quills on wire. */
export const harpsichord = () => pluck({ bright: 1, fade: 0.7, release: 0.08 })

export const bowed = (bright = 2400): Instrument => tone({
  blend: [{ wave: 'saw', gain: 0.45, detune: -8 }, { wave: 'saw', gain: 0.45, detune: 8 }, { wave: 'saw', gain: 0.4, detune: 1 }],
  shape: { attack: 0.022, decay: 0.2, sustain: 0.7, release: 0.12 },
  open: [bright * 0.5, bright, bright * 0.7],
  sweep: 0.12,
})

export const organ = (bright = 4200): Instrument => tone({
  blend: [
    { wave: 'sine', gain: 0.5, octave: -1 }, { wave: 'triangle', gain: 0.9 }, { wave: 'sine', gain: 0.55, octave: 1, detune: 2 },
    { wave: 'sine', gain: 0.35, octave: 1, detune: 702 }, { wave: 'sine', gain: 0.3, octave: 2, detune: -2 }, { wave: 'saw', gain: 0.16, detune: 3 },
  ],
  shape: { attack: 0.03, release: 0.22 },
  open: [bright * 0.6, bright, bright],
  breath: 0.05,
})

/** Lips, not metal. */
export const whistler = (): Instrument => tone({
  blend: [{ wave: 'sine', gain: 1 }, { wave: 'sine', gain: 0.06, octave: 1 }],
  shape: { attack: 0.03, decay: 0.2, sustain: 0.9, release: 0.07 },
  open: [6000, 7000, 7000],
  vibrato: [24, 5.8, 0.12],
  scoop: 90,
  breath: 0.12,
})

export const tremolo = (rate = 12, bright = 1800): Instrument => tone({
  blend: [{ wave: 'saw', gain: 0.5, detune: -9 }, { wave: 'saw', gain: 0.5, detune: 9 }],
  shape: { attack: 0.25, release: 0.4 },
  open: [bright * 0.4, bright, bright],
  sweep: 1,
  tremble: rate,
})

export const pulse = (bright = 1500): Instrument => tone({
  blend: [{ wave: 'pulse', gain: 0.7 }, { wave: 'saw', gain: 0.3, detune: 6 }],
  shape: { attack: 0.003, decay: 0.09, sustain: 0.25, release: 0.05 },
  open: [bright, bright, bright * 0.35],
  sweep: 0.06,
  resonance: 1.6,
})

const VOWELS = {
  ah: [[680, 1, 5], [1090, 0.7, 7], [2550, 0.5, 8], [3400, 0.3, 8]],
  oo: [[330, 1, 4], [760, 0.45, 7], [2300, 0.14, 9]],
} as const

export const choir = (vowel: keyof typeof VOWELS, attack = 0.35): Instrument => ({
  play: ({ freq, gate, random }) => {
    const release = 0.7
    const raw = seconds(gate + release)
    for (const detune of [-9, 0, 8]) {
      osc(raw, 'saw', freq * cents(detune), 0.33, random(), vibrato(16, 4.7 + random() * 0.9, 0.3, random()))
    }
    noise(raw, 0.05, random)
    const out = seconds(gate + release)
    for (const [formant, gain, q] of VOWELS[vowel]) add(out, filter(raw.slice(), 'band', formant, q), gain)
    add(out, filter(raw, 'low', freq * 1.4), 0.25)
    return level(envelope(out, gate, { attack, release }))
  },
})
