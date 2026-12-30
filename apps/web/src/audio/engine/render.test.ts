import { describe, expect, it } from 'vitest'
import { TRACKS, type JingleName, type ScoreName } from '../names'
import { songs } from '../score/index'
import { jingles } from '../score/jingles'
import { seconds, TAU, RATE } from './dsp'
import { limit, loudness } from './master'
import { renderSong, type Rendered } from './render'

const cache = new Map<ScoreName, Rendered>()
const track = (name: ScoreName) => {
  if (!cache.has(name)) cache.set(name, renderSong(songs[name]))
  return cache.get(name)!
}
const peak = (samples: Float32Array) => samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
const mean = (samples: Float32Array) => samples.reduce((sum, value) => sum + value, 0) / samples.length
const power = (samples: Float32Array) => samples.reduce((sum, value) => sum + value * value, 0) / samples.length

describe('rendered tracks', () => {
  it.each(TRACKS)('%s is clean, level and loops', (name) => {
    const { base: [left, right], danger, storm } = track(name)
    const adding = (side: Float32Array, more: Float32Array | null) => (more ? side.map((value, i) => value + more[i]!) : side)
    const both = [left, right].map((side) => adding(side, danger))
    const layers = [left, right, ...both, ...both.map((side) => adding(side, storm)), ...[danger, storm].filter((layer) => layer !== null)]
    for (const layer of layers) {
      expect(peak(layer)).toBeLessThanOrEqual(0.9)
      expect(Math.abs(mean(layer))).toBeLessThan(0.001)
      expect(layer.length).toBe(left.length)
    }

    // a click at the loop point would bend sharply
    for (const side of [left, right]) {
      const bend = (i: number) => Math.abs(side.at(i - 1)! - 2 * side.at(i)! + side.at((i + 1) % side.length)!)
      const usual = Array.from({ length: 4000 }, (_, i) => bend(1 + i * 400)).sort((a, b) => a - b)
      expect(Math.max(bend(-1), bend(0))).toBeLessThanOrEqual(usual[3990]!)
    }

    // no holes longer than 0.4 s
    const window = Math.round(RATE * 0.4)
    for (let at = 0; at + window <= left.length; at += window) expect(power(left.subarray(at, at + window))).toBeGreaterThan(1e-6)
  })

  it('keeps every track within 3 dB', () => {
    const levels = TRACKS.map((name) => loudness(track(name).base))
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThanOrEqual(3)
  })

  it('renders the same samples every time', () => {
    const again = renderSong(songs.rival)
    expect(again.base[0]).toEqual(track('rival').base[0])
    expect(again.danger).toEqual(track('rival').danger)
  })

  it('lets jingles ring out to silence', () => {
    for (const song of Object.values(jingles)) {
      const { base: [left] } = renderSong(song, { loop: false })
      expect(left.length / RATE).toBeLessThan(13)
      expect(peak(left)).toBeLessThanOrEqual(0.9)
      expect(peak(left.subarray(-320))).toBeLessThan(0.02)
    }
  })

  it('swells the encounter themes with their rarity', () => {
    const loudest = (name: JingleName) => {
      const { base } = renderSong(jingles[name], { loop: false })
      const moments = Array.from({ length: Math.floor(base[0].length / RATE) }, (_, second) =>
        loudness(base.map((side) => side.subarray(second * RATE, (second + 1) * RATE))))
      return Math.max(...moments)
    }
    const levels = (['rare', 'epic', 'legend', 'ancient'] as const).map(loudest)
    levels.slice(1).forEach((level, i) => expect(level).toBeGreaterThan(levels[i]! + 0.5))
  })
})

describe('master', () => {
  const tone = (gain: number) => seconds(2).map((_, i) => gain * Math.sin((TAU * 997 * i) / RATE))

  it('measures a reference tone', () => {
    expect(loudness([tone(1)])).toBeCloseTo(-3.01, 0)
    expect(loudness([tone(0.1)])).toBeCloseTo(-23.01, 0)
  })

  it('limits the sum of both layers and keeps their balance', () => {
    const base = tone(0.7)
    const layer = tone(0.7)
    limit([base], [layer], true)
    expect(peak(base.map((value, i) => value + layer[i]!))).toBeLessThanOrEqual(0.861)
    expect(base).toEqual(layer)
  })
})
