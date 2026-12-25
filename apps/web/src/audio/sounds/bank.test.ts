import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { shortLoudness } from '../engine/master'
import { LADDER } from '../mix'
import { CAPTAIN, DEFEATS, SOUNDS, type SoundName } from '../names'
import { closest, copyOf, lasting, portrait, SAME, unlike } from '../testing/portrait'
import { bank, renderSound } from './bank'

const known = new Map<SoundName, number>()
// a peak says little about a click of 30 ms
function loudnessOf(name: SoundName) {
  const loud = known.get(name) ?? shortLoudness(renderSound(name))
  known.set(name, loud)
  return loud
}
const facesOf = (names: readonly SoundName[]) => new Map<string, ReturnType<typeof portrait>>(names.map((name) => [name, portrait([renderSound(name)])]))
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
    const loudest = Math.max(...SOUNDS.filter(isFootstep).map(loudnessOf))
    expect(loudest).toBeLessThan(Math.min(...SOUNDS.filter((name) => !isFootstep(name)).map(loudnessOf)) - 2)
  })

  it('climbs in loudness from bookkeeping over hits and crits to a signature', () => {
    const steps = [LADDER.note, LADDER.hit, LADDER.crit, LADDER.signature].map((names) => names.map(loudnessOf))
    for (const [i, step] of steps.slice(1).entries()) expect(Math.min(...step)).toBeGreaterThan(Math.max(...steps[i]!))
  })

  it('has a chain that grows with every link', () => {
    expect(loudnessOf('chain3')).toBeGreaterThan(loudnessOf('chain2') + 1)
    expect(loudnessOf('chain4')).toBeGreaterThan(loudnessOf('chain3') + 1)
  })

  it('has 14 defeats that nobody mixes up', () => {
    for (const name of DEFEATS) {
      const heard = lasting(renderSound(name))
      expect(heard, name).toBeGreaterThan(0.7)
      expect(heard, name).toBeLessThan(1.2)
    }
    expect(closest(facesOf(DEFEATS)).filter(([gap]) => gap < 0.16)).toEqual([])
  })

  it('has commands that share a signal and still differ', () => {
    const commands = CAPTAIN.filter((name) => /^command[A-Z]/.test(name))
    expect(commands).toHaveLength(9)
    expect(closest(facesOf(commands)).filter(([gap]) => gap < 0.1)).toEqual([])
    const signal = (name: SoundName) => portrait([renderSound(name).subarray(0, 0.3 * RATE)])
    for (const name of commands) expect(unlike(signal(name), signal('command')), name).toBeLessThan(SAME)
  })

  it('would notice a defeat that is only another one in a lower key', () => {
    const faces = facesOf(DEFEATS)
    const copies = DEFEATS.map((name) => unlike(faces.get(name)!, portrait([copyOf(renderSound(name), 0.84)])))
    expect(copies.sort((a, b) => a - b)[copies.length >> 1]).toBeLessThan(SAME)
  })

  it('has a purr that loops without a seam', () => {
    const purr = renderSound('purr')
    expect(purr.length / RATE).toBeGreaterThan(2)
    for (const i of [0, 1, -1, -2]) expect(Math.abs(purr.at(i)!)).toBeLessThan(0.002)
  })
})
