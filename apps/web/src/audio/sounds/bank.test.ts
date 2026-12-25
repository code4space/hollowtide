import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { SOUNDS, type SoundName } from '../names'
import { bank, renderSound } from './bank'

const peakOf = (name: SoundName) => renderSound(name).reduce((most, value) => Math.max(most, Math.abs(value)), 0)
const isFootstep = (name: SoundName) => /^step[A-Z]/.test(name)

describe('sound bank', () => {
  it('covers every name and nothing else', () => {
    expect(Object.keys(bank).sort()).toEqual([...SOUNDS].sort())
  })

  it.each(SOUNDS)('%s is audible, clean and ends in silence', (name) => {
    const samples = renderSound(name)
    const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
    expect(peak).toBeGreaterThan(isFootstep(name) ? 0.03 : 0.08)
    expect(peak).toBeLessThanOrEqual(0.9)
    expect(samples.length / RATE).toBeLessThan(3.5)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.001)
    expect(Math.abs(samples.reduce((sum, value) => sum + value, 0) / samples.length)).toBeLessThan(0.002)
    expect(renderSound(name)).toEqual(samples)
  })

  it('keeps footsteps below everything else', () => {
    const loudest = Math.max(...SOUNDS.filter(isFootstep).map(peakOf))
    expect(loudest).toBeLessThan(Math.min(...SOUNDS.filter((name) => !isFootstep(name)).map(peakOf)))
  })

  it('has a purr that loops without a seam', () => {
    const purr = renderSound('purr')
    expect(purr.length / RATE).toBeGreaterThan(2)
    for (const i of [0, 1, -1, -2]) expect(Math.abs(purr.at(i)!)).toBeLessThan(0.002)
  })
})
