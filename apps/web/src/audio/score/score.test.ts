import { describe, expect, it } from 'vitest'
import { compile, GUISES, scaleClasses, transpose } from '../engine/notation'
import { TRACKS } from '../names'
import { songs } from './index'
import { jingles } from './jingles'

const everything = [...Object.values(songs), ...Object.values(jingles)]

describe('score', () => {
  it('has a song for every track', () => {
    expect(Object.keys(songs).sort()).toEqual([...TRACKS].sort())
  })

  it.each(everything)('$name stays in key and uses every voice', (song) => {
    const { notes } = compile(song)
    const scales = Object.fromEntries(Object.entries(song.sections).map(([name, section]) => [name, scaleClasses(section)]))
    const strays = notes.filter((note) => !note.hit && !scales[note.section]!.has(note.midi % 12))
    expect(strays).toEqual([])
    expect(new Set(notes.map((note) => note.voice))).toEqual(new Set(Object.keys(song.voices)))
  })

  it.each(everything)('$name states the tide motif', (song) => {
    const line = compile(song).notes.filter((note) => note.voice === song.motif.voice)
    const shape = GUISES[song.motif.guise]
    const stated = line.some((_, i) => shape.every((step, k) => line[i + k + 1] && line[i + k + 1]!.midi - line[i + k]!.midi === step))
    expect(stated).toBe(true)
  })

  it.each(Object.values(songs))('$name loops after 40 to 90 seconds with several sections', (song) => {
    const length = (compile(song).beats * 60) / song.bpm
    expect(length).toBeGreaterThanOrEqual(40)
    expect(length).toBeLessThanOrEqual(90)
    expect(new Set(song.form.split(' ')).size).toBeGreaterThanOrEqual(2)
  })

  it('resolves the finale to major only in the danger layer', () => {
    const thirds = compile(songs.finale).notes.filter((note) => note.section === 'D' && !note.hit && note.midi % 12 === 6)
    expect(thirds.length).toBeGreaterThan(0)
    expect(thirds.every((note) => songs.finale.voices[note.voice]!.danger)).toBe(true)
  })
})

describe('notation', () => {
  const sound = { play: () => new Float32Array(1) }
  const song = (part: string, chords = 'C') => ({
    name: 'test', bpm: 60, meter: 4, form: 'A', motif: { voice: 'v', guise: 'tide' as const },
    voices: { v: { sound, gain: 0, low: 60 } },
    sections: { A: { bars: 2, scale: 'c major', chords, parts: { v: part } } },
  })
  const play = (part: string, chords?: string) => compile(song(part, chords)).notes.map((note) => [note.midi, note.start, note.beats])

  it('splits bars evenly and folds holds across bars', () => {
    expect(play('c4 . e4 - | g4 .')).toEqual([[60, 0, 2], [64, 2, 1], [67, 4, 4]])
    expect(play('c4 | .')).toEqual([[60, 0, 8]])
  })

  it('reads chord tones, stacks and repeats', () => {
    expect(play('0 3+4 | %', 'C | F')).toEqual([[60, 0, 2], [72, 2, 2], [76, 2, 2], [60, 4, 2], [72, 6, 2], [77, 6, 2]])
    expect(play('@r', 'C/G | F')).toEqual([[67, 0, 4], [65, 4, 4]])
  })

  it('rejects mistakes', () => {
    expect(() => play('. c4')).toThrow('nothing to hold')
    expect(() => play('c4 | d4 | e4')).toThrow('do not fill')
    expect(() => play('h4')).toThrow('Unknown note')
    expect(() => play('c4', 'Cwhat')).toThrow('Unknown chord')
  })

  it('transposes notes and chords but not tokens', () => {
    const moved = transpose({ bars: 1, scale: 'c dorian', chords: 'Cm7 Bb7', parts: { v: "c4' eb5, 0 r" } }, 3, 'd# dorian')
    expect(moved).toMatchObject({ scale: 'd# dorian', chords: 'D#m7 C#7', parts: { v: "d#4' f#5, 0 r" } })
  })
})
