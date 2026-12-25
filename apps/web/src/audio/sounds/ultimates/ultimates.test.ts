import { beforeAll, describe, expect, it } from 'vitest'
import { RATE } from '../../engine/dsp'
import { CEILING, shortLoudness } from '../../engine/master'
import { mean, peak } from '../../testing/ear'
import { closest, copyOf, lasting, mono, portrait, unlike, type Portrait } from '../../testing/portrait'
import { BEATS, ULTIMATES, type Part, type UltimateId } from './beats'
import { renderUltimate } from './index'

const PARTS = ['rise', 'strike'] as const
// a copy in another key or at another pace stays below this
const COPY = 0.07
const APART = { rise: 0.08, strike: 0.09, whole: 0.13 }
const LOUDNESS = { rise: [-21, -15], strike: [-15, -8] } as const

const join = (first: Float32Array, second: Float32Array) => {
  const out = new Float32Array(first.length + second.length)
  out.set(first)
  out.set(second, first.length)
  return out
}

const loudnessAt = (samples: Float32Array, from: number, to: number) =>
  Math.sqrt(samples.subarray(from * RATE, to * RATE).reduce((sum, value) => sum + value * value, 0) / ((to - from) * RATE))

describe('sounds of the ultimates', () => {
  const sounds = {} as Record<UltimateId, Record<Part, Float32Array[]>>
  const times: number[] = []
  beforeAll(() => {
    for (const id of ULTIMATES) {
      sounds[id] = {} as Record<Part, Float32Array[]>
      for (const part of PARTS) {
        const start = performance.now()
        sounds[id][part] = renderUltimate(id, part)
        times.push(performance.now() - start)
      }
    }
  }, 120_000)

  it.each(ULTIMATES)('%s is clean, loud enough and ends in silence', (id) => {
    for (const part of PARTS) {
      const sides = sounds[id][part]
      expect(sides).toHaveLength(2)
      for (const side of sides) {
        expect(peak(side)).toBeLessThanOrEqual(CEILING + 0.001)
        expect(Math.abs(mean(side))).toBeLessThan(0.002)
        expect(Math.abs(side[0]!)).toBeLessThan(0.001)
        expect(Math.abs(side.at(-1)!)).toBeLessThan(0.001)
      }
      const [least, most] = LOUDNESS[part]
      expect(shortLoudness(...sides), part).toBeGreaterThan(least)
      expect(shortLoudness(...sides), part).toBeLessThan(most)
    }
    expect(sounds[id].rise[0]!.length / RATE).toBeCloseTo(BEATS[id].rise, 3)
    const tail = lasting(mono(sounds[id].strike))
    expect(tail).toBeGreaterThan(0.8)
    expect(sounds[id].strike[0]!.length / RATE).toBeLessThanOrEqual(1.81)
  })

  it.each(ULTIMATES)('%s can be heard where its blows land', (id) => {
    const strike = mono(sounds[id].strike)
    const usual = loudnessAt(strike, 0, strike.length / RATE)
    for (const blow of BEATS[id].blows) expect(loudnessAt(strike, blow, blow + 0.15), `${blow}`).toBeGreaterThan(usual * 0.35)
  })

  it('is always the same', () => {
    for (const part of PARTS) expect(renderUltimate('underOath', part)).toEqual(sounds.underOath[part])
  })

  it('is ready in time', () => {
    expect(times.sort((a, b) => a - b)[times.length >> 1]).toBeLessThan(150)
  })

  describe('told apart with closed eyes', () => {
    const faces = (part: Part | 'whole') => new Map<string, Portrait>(ULTIMATES.map((id) => {
      const { rise, strike } = sounds[id]
      return [id, portrait(part === 'whole' ? rise.map((side, i) => join(side, strike[i]!)) : sounds[id][part])]
    }))

    it.each(['rise', 'strike', 'whole'] as const)('has no two alike by their %s', (part) => {
      expect(closest(faces(part)).filter(([gap]) => gap < APART[part])).toEqual([])
    })

    it('would notice the same recipe in another key', () => {
      for (const id of ULTIMATES) {
        const strike = sounds[id].strike
        for (const pace of [0.84, 1.122]) expect(unlike(portrait(strike), portrait(strike.map((side) => copyOf(side, pace)))), id).toBeLessThan(COPY)
      }
    })
  })
})
