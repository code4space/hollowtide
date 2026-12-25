import { describe, expect, it } from 'vitest'
import { crush, osc, RATE, seconds, TAU, waveTable } from './dsp'

const tone = () => seconds(0.1).map((_, i) => 0.95 * Math.sin((TAU * 440 * i) / RATE))

describe('crush', () => {
  it('leaves only the steps of its bit depth', () => {
    const levels = new Set(crush(tone(), 3, 1))
    expect(levels.size).toBeGreaterThan(4)
    expect(levels.size).toBeLessThanOrEqual(9)
  })

  it('holds each sample as long as told', () => {
    const held = crush(tone(), 8, 4)
    for (let i = 0; i + 4 <= held.length; i += 4) expect(new Set(held.subarray(i, i + 4)).size).toBe(1)
  })
})

describe('drawn waves', () => {
  it('reads sixteen steps of four bits, without offset', () => {
    const table = waveTable('#8bdeedb874211247', 1)
    const mean = table.reduce((sum, value) => sum + value, 0) / table.length
    expect(Math.abs(mean)).toBeLessThan(0.01)
    expect(Math.max(...table)).toBeGreaterThan(0.5)
  })

  it('stays soft at the top of the range', () => {
    const high = osc(seconds(0.05), '#0f0f0f0f0f0f0f0f', 3000, 1)
    expect(Math.max(...high.map(Math.abs))).toBeLessThan(1.5)
  })
})
