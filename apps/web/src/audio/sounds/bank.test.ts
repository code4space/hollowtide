import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { SOUNDS } from '../names'
import { bank, renderSound } from './bank'

describe('sound bank', () => {
  it('covers every name and nothing else', () => {
    expect(Object.keys(bank).sort()).toEqual([...SOUNDS].sort())
  })

  it.each(SOUNDS)('%s is audible, clean and ends in silence', (name) => {
    const samples = renderSound(name)
    const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
    expect(peak).toBeGreaterThan(0.08)
    expect(peak).toBeLessThanOrEqual(0.9)
    expect(samples.length / RATE).toBeLessThan(3.5)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.001)
    expect(Math.abs(samples.reduce((sum, value) => sum + value, 0) / samples.length)).toBeLessThan(0.002)
    expect(renderSound(name)).toEqual(samples)
  })
})
