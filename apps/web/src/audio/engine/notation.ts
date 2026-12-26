import type { Instrument } from './instruments.ts'

/**
 * Pattern language. Bars are split by `|`, and a bar divides evenly among its tokens.
 *   d4 f#5 a3+d4   notes or stacks       x        one hit at the voice pitch
 *   0 1 2 …        chord tones upwards   *        whole chord
 *   r q o          bass root, fifth, octave
 *   . hold   - rest   % repeat last bar   suffix ' accent, suffix , soft
 * A whole pattern of `@` holds each chord, `@r` holds each root.
 */
export interface Voice {
  sound: Instrument
  /** Level in dB. */
  gain: number
  pan?: number
  room?: number
  echo?: number
  /** Lowest midi note for chord tones and roots. */
  low?: number
  /** Midi note for `x`. */
  pitch?: number
  /** Share of the written length that sounds. */
  gate?: number
  /** Two takes, left and right. */
  wide?: boolean
  danger?: boolean
  /** Third layer, only for the last phase of a Sleeper. */
  storm?: boolean
  /** Octave stack that fades at both ends. */
  endless?: number
}

export interface Section {
  bars: number
  scale: string
  extra?: string
  chords: string
  parts: Record<string, string>
}

export interface Song {
  name: string
  bpm: number
  /** Counted beats per bar. */
  meter: number
  swing?: number
  /** Loudness offset in dB. */
  level?: number
  echo?: { beats: number; feedback: number }
  room?: { seconds: number; dark: number }
  /** Seconds a jingle rings out. */
  tail?: number
  voices: Record<string, Voice>
  sections: Record<string, Section>
  form: string
  /** Where the tide motif is stated. */
  motif: { voice: string; guise: keyof typeof GUISES }
}

export interface ScoreNote {
  voice: string
  section: string
  start: number
  beats: number
  midi: number
  velocity: number
  /** Written as a drum hit. */
  hit: boolean
}

export interface ChordSpan {
  start: number
  beats: number
  name: string
  tones: number[]
  bass: number
}

export interface Score {
  beats: number
  notes: ScoreNote[]
  chords: ChordSpan[]
}

// tide rises, crests, stops short
export const GUISES = {
  tide: [5, 2, -5],
  mirrored: [-5, -2, 5],
  returning: [5, -2, -5],
} as const

const LETTERS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
}
const QUALITIES: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  6: [0, 4, 7, 9], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7], m9: [0, 3, 7, 10, 14], dim: [0, 3, 6],
}

const SOFT = 0.62
const PLAIN = 0.82

export function pitchClass(name: string) {
  const base = LETTERS[name[0]!.toLowerCase()]
  if (base === undefined) throw new Error(`Unknown pitch ${name}`)
  return (base + (name[1] === '#' ? 1 : name[1] === 'b' ? 11 : 0)) % 12
}

export function midi(name: string) {
  const match = /^([a-g][#b]?)(\d)$/.exec(name)
  if (!match) throw new Error(`Unknown note ${name}`)
  const accidental = match[1]![1] === '#' ? 1 : match[1]![1] === 'b' ? -1 : 0
  return LETTERS[match[1]![0]!]! + accidental + 12 * (Number(match[2]) + 1)
}

export function scaleClasses(section: Section) {
  const [root, mode] = section.scale.split(' ')
  const steps = SCALES[mode!]
  if (!steps) throw new Error(`Unknown scale ${section.scale}`)
  const extras = section.extra?.split(' ').map(pitchClass) ?? []
  return new Set([...steps.map((step) => (step + pitchClass(root!)) % 12), ...extras])
}

function parseChord(name: string) {
  const match = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name)
  const shape = match && QUALITIES[match[2]!]
  if (!match || !shape) throw new Error(`Unknown chord ${name}`)
  const root = pitchClass(match[1]!)
  return { tones: shape.map((step) => (root + step) % 12), root, bass: match[3] ? pitchClass(match[3]) : root }
}

interface Token {
  text: string
  start: number
  beats: number
}

/** Splits a pattern into timed tokens with holds folded in. */
function tokens(pattern: string, bars: number, meter: number, where: string): Token[] {
  const written: string[][] = []
  for (const bar of pattern.split('|').map((part) => part.trim()).filter(Boolean)) {
    const last = written.at(-1)
    if (bar === '%' && !last) throw new Error(`${where}: nothing to repeat`)
    written.push(bar === '%' ? last! : bar.split(/\s+/))
  }
  if (!written.length || bars % written.length) throw new Error(`${where}: ${written.length} bars do not fill ${bars}`)
  const result: Token[] = []
  for (let bar = 0; bar < bars; bar++) {
    const cells = written[bar % written.length]!
    const beats = meter / cells.length
    cells.forEach((text, i) => {
      if (text !== '.') result.push({ text, start: bar * meter + i * beats, beats })
      else if (result.length) result.at(-1)!.beats += beats
      else throw new Error(`${where}: nothing to hold`)
    })
  }
  return result
}

const above = (tone: number, low: number) => low + ((((tone - low) % 12) + 12) % 12)

function voicing(tones: number[], low: number) {
  return tones.map((tone) => above(tone, low)).sort((a, b) => a - b)
}

function chordSpans(section: Section, meter: number, where: string) {
  return tokens(section.chords, section.bars, meter, `${where} chords`).map(({ text, start, beats }) => {
    const { tones, bass, root } = parseChord(text)
    return { start, beats, name: text, tones, bass, root }
  })
}

type Span = ReturnType<typeof chordSpans>[number]

function pitches(text: string, voice: Voice, span: Span): number[] {
  const low = voice.low ?? 60
  if (text === 'x') return [voice.pitch ?? 60]
  if (text === '*') return voicing(span.tones, low)
  if (text === 'r') return [above(span.bass, low)]
  if (text === 'o') return [above(span.bass, low) + 12]
  if (text === 'q') return [above(span.root + 7, above(span.bass, low))]
  if (/^\d+(\+\d+)*$/.test(text)) {
    const chord = voicing(span.tones, low)
    return text.split('+').map((digit) => {
      const index = Number(digit)
      return chord[index % chord.length]! + 12 * Math.floor(index / chord.length)
    })
  }
  return text.split('+').map(midi)
}

export function compile(song: Song): Score {
  const notes: ScoreNote[] = []
  const chords: ChordSpan[] = []
  let origin = 0
  for (const name of song.form.split(' ')) {
    const section = song.sections[name]
    if (!section) throw new Error(`${song.name}: no section ${name}`)
    const where = `${song.name} ${name}`
    const spans = chordSpans(section, song.meter, where)
    for (const span of spans) chords.push({ ...span, start: span.start + origin })
    for (const [voiceName, pattern] of Object.entries(section.parts)) {
      const voice = song.voices[voiceName]
      if (!voice) throw new Error(`${where}: no voice ${voiceName}`)
      const place = (text: string, start: number, beats: number, span: Span) => {
        const accent = text.endsWith("'") ? 1 : text.endsWith(',') ? SOFT * SOFT : PLAIN
        const core = text.replace(/[',]$/, '')
        for (const pitch of pitches(core, voice, span)) {
          notes.push({ voice: voiceName, section: name, start: origin + start, beats, midi: pitch, velocity: accent, hit: core === 'x' })
        }
      }
      if (pattern.startsWith('@')) {
        for (const span of spans) place(pattern.slice(1) || '*', span.start, span.beats, span)
        continue
      }
      for (const { text, start, beats } of tokens(pattern, section.bars, song.meter, `${where} ${voiceName}`)) {
        if (text === '-') continue
        const span = spans.findLast((item) => item.start <= start + 1e-6)!
        place(text, start, beats, span)
      }
    }
    origin += section.bars * song.meter
  }
  return { beats: origin, notes, chords }
}

/** Shifts written notes and chords, keeping chord-tone tokens. */
export function transpose(section: Section, steps: number, scale: string): Section {
  const names = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']
  const shiftNote = (_: string, name: string) => {
    const value = midi(name) + steps
    return names[value % 12]! + (Math.floor(value / 12) - 1)
  }
  const shiftRoot = (root: string) => {
    const name = names[(pitchClass(root) + steps + 120) % 12]!
    return name[0]!.toUpperCase() + name.slice(1)
  }
  return {
    ...section,
    scale,
    chords: section.chords.replace(/[A-G][#b]?/g, shiftRoot),
    parts: Object.fromEntries(
      Object.entries(section.parts).map(([voice, text]) => [voice, text.replace(/([a-g][#b]?\d)/g, shiftNote)]),
    ),
  }
}
