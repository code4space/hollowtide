import { describe, expect, it } from 'vitest'
import { loudness, shortLoudness } from '../engine/master'
import { RATE } from '../engine/dsp'
import { MOMENTS, PLACES, TIDES, type Scene } from '../names'
import { mean, peak, rms, shareAbove, spectrum } from '../testing/ear'
import { beds } from './beds'
import { HAPPENINGS } from './happenings'
import { LOOP_LOUDNESS, LOOP_RATE, renderBed } from './loop'
import { MOMENT_LOUDNESS, renderMoment } from './moments'

const SCENES: Scene[] = [...PLACES, ...TIDES]
const PARTS = SCENES.flatMap((scene) => [0, 1].map((part) => ({ name: `${scene}${part}`, bed: beds[scene][part]! })))
const double = (samples: Float32Array) => Float32Array.from({ length: samples.length * 2 }, (_, i) => samples[i >> 1]!)

describe('beds', () => {
  it('covers every place and tide', () => {
    expect(Object.keys(beds).sort()).toEqual([...SCENES].sort())
  })

  it.each(PARTS)('$name has no seam, no holes and stays soft', ({ name, bed }) => {
    const sides = renderBed(bed, name)
    expect(sides).toHaveLength(2)
    for (const side of sides) {
      expect(peak(side)).toBeLessThan(0.6)
      expect(Math.abs(mean(side))).toBeLessThan(0.001)

      const bend = (i: number) => Math.abs(side.at(i - 1)! - 2 * side.at(i)! + side.at((i + 1) % side.length)!)
      const usual = Array.from({ length: 4000 }, (_, i) => bend(1 + i * 30)).sort((a, b) => a - b)
      expect(Math.max(bend(-1), bend(0))).toBeLessThanOrEqual(usual[3990]!)

      const second = LOOP_RATE / 2
      for (let at = 0; at + second <= side.length; at += second) expect(rms(side.subarray(at, at + second))).toBeGreaterThan(0.004)
    }
    expect(Math.abs(loudness(sides.map(double)) - LOOP_LOUDNESS)).toBeLessThan(1.5)
  })

  it('pairs loops that take minutes to line up', () => {
    for (const scene of SCENES) {
      const [long, short] = beds[scene].map(({ seconds }) => Math.round(seconds * 10)) as [number, number]
      const meet = Array.from({ length: 600 }, (_, i) => i + 1).find((turn) => (turn * long) % short === 0)! * long
      expect(meet / 10, scene).toBeGreaterThan(120)
    }
  })
})

describe('moments', () => {
  it('uses every moment somewhere', () => {
    const used = Object.values(HAPPENINGS).flat().map(({ name }) => name)
    expect([...new Set(used)].sort()).toEqual([...MOMENTS].sort())
  })

  it.each(MOMENTS)('%s is even, soft and ends in silence', (name) => {
    const samples = renderMoment(name)
    expect(peak(samples)).toBeLessThan(0.9)
    expect(Math.abs(shortLoudness(samples) - MOMENT_LOUDNESS)).toBeLessThan(0.5)
    expect(samples.length / RATE).toBeLessThan(4.5)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.001)
    expect(shareAbove(spectrum(samples), 8_000)).toBeLessThan(0.1)
  })
})
