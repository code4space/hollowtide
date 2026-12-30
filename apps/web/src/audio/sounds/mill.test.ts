import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { shortLoudness } from '../engine/master'
import { MILL, type SoundName } from '../names'
import { centroid, onsets, peak, rms, spectrum } from '../testing/ear'
import { closest, portrait } from '../testing/portrait'
import { noteUp } from '../tuning'
import { renderSound } from './bank'

const colourOf = (name: SoundName) => centroid(spectrum(renderSound(name)))

describe('the sounds of the Tide Mill', () => {
  it('differ from each other', () => {
    expect(closest(new Map(MILL.map((name) => [name, portrait([renderSound(name)])]))).filter(([gap]) => gap < 0.15)).toEqual([])
  })

  it('has a wheel that goes round without a seam, and stays below everything that is said', () => {
    const wheel = renderSound('millWheel')
    const edge = Math.round(RATE * 0.02)
    expect(peak(wheel.subarray(0, edge))).toBeLessThan(0.002)
    expect(peak(wheel.subarray(-edge))).toBeLessThan(0.002)
    const loudest = shortLoudness(wheel)
    for (const name of MILL.filter((one) => !['millWheel', 'millCount', 'oilCan'].includes(one))) expect(shortLoudness(renderSound(name)), name).toBeGreaterThan(loudest)
    expect(colourOf('millWheel')).toBeLessThan(900)
  })

  it('comes to rest slower and slower', () => {
    const times = onsets(renderSound('millRest')).filter((at) => at < 2)
    const [first, last] = [times.slice(0, 3), times.slice(-3)].map((some) => some.at(-1)! - some[0]!) as [number, number]
    expect(last).toBeGreaterThan(first * 1.3)
  })

  it('sends feet away, and brings them nearer under a warmer bell', () => {
    expect(colourOf('millHome')).toBeLessThan(colourOf('millOff') * 0.8)
    const start = (name: SoundName) => rms(renderSound(name).subarray(0, RATE * 0.12))
    expect(start('millOff')).toBeGreaterThan(start('millHome') * 1.5)
  })

  it('hammers three times before the wheel catches', () => {
    const blows = onsets(renderSound('millMended')).filter((at) => at < 0.9)
    expect(blows).toHaveLength(3)
  })

  it('counts up a scale that rises with every step', () => {
    const notes = Array.from({ length: 12 }, (_, i) => noteUp(i))
    expect(notes[0]).toBe(1)
    expect(notes[5]).toBe(2)
    expect(notes).toEqual(notes.toSorted((a, b) => a - b))
  })
})
