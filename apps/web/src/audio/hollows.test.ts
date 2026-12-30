import { describe, expect, it } from 'vitest'
import { RATE } from './engine/dsp'
import { shortLoudness } from './engine/master'
import { HOLLOWS, type HollowSounds } from './hollows'
import { CATCHING, ORRERY, STAIR, type SoundName } from './names'
import { renderSound } from './sounds/bank'
import { onsets, rms, shareAbove, spectrum } from './testing/ear'
import { closest, lasting, portrait } from './testing/portrait'

const PLACES = Object.entries(HOLLOWS) as [string, HollowSounds][]
const GRADES = [3, 4, 5, 6] as const
const facesOf = (names: readonly SoundName[]) => new Map<string, ReturnType<typeof portrait>>(names.map((name) => [name, portrait([renderSound(name)])]))
const alike = (names: readonly SoundName[], limit: number) => closest(facesOf(names)).filter(([gap]) => gap < limit)
const loud = (name: SoundName) => shortLoudness(renderSound(name))

describe('the sounds of the hollows', () => {
  it('lets nobody mix up two moments of one place', () => {
    expect(alike(STAIR, 0.12)).toEqual([])
    expect(alike(ORRERY, 0.12)).toEqual([])
  })

  it('gives each place its own search, its own steps and its own hints', () => {
    const spoken = PLACES.flatMap(([, { begins, goesOn, climb, hints }]) => [begins, goesOn.sound, climb, ...Object.values(hints)])
    expect(new Set(spoken).size).toBe(spoken.length)
    for (const pick of [({ begins }) => begins, ({ goesOn }) => goesOn.sound, ({ climb }) => climb] as ((place: HollowSounds) => SoundName)[]) {
      expect(alike(PLACES.map(([, place]) => pick(place)), 0.18)).toEqual([])
    }
    for (const grade of GRADES) expect(alike(PLACES.map(([, { hints }]) => hints[grade]), 0.09), `grade ${grade}`).toEqual([])
  })

  it.each(PLACES)('%s takes more time for a greater guest, and says more', (_, { hints }) => {
    const long = GRADES.map((grade) => lasting(renderSound(hints[grade])))
    expect(long).toEqual(long.toSorted((a, b) => a - b))
    expect(loud(hints[5])).toBeGreaterThan(loud(hints[3]) + 1.5)
    // the last one is a silence, not a shout
    expect(loud(hints[6])).toBeLessThan(loud(hints[5]))
  })

  it.each(PLACES)('%s searches below its first sign, and stays in tune', (_, { begins, goesOn }) => {
    expect(loud(goesOn.sound)).toBeLessThan(loud(begins) + 1)
    for (let i = 0; i < 24; i++) {
      const pitch = goesOn.pitch(i)
      expect(pitch).toBeGreaterThan(0.45)
      expect(pitch).toBeLessThan(2)
    }
  })

  it('leads down the stair, lamp by lamp', () => {
    const rates = Array.from({ length: 9 }, (_, i) => HOLLOWS.stair.goesOn.pitch(i))
    expect(rates).toEqual(rates.toSorted((a, b) => b - a))
  })

  it('knocks three times from under the lowest step', () => {
    const samples = renderSound('stairLast')
    const around = (at: number) => rms(samples.subarray(at * RATE, (at + 0.05) * RATE))
    for (const knock of [0.45, 0.85, 1.25]) expect(around(knock), `knock at ${knock}`).toBeGreaterThan(around(knock - 0.05) * 1.8)
  })

  it('has clockwork that slows down before it stops', () => {
    const ticks = onsets(renderSound('orreryLast')).filter((at) => at < 1.1)
    const gaps = ticks.slice(1).map((at, i) => at - ticks[i]!)
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[0]! * 1.6)
  })

  it('greets somebody grown first small, then large, and like nothing else', () => {
    const samples = renderSound('grownUp')
    const at = (from: number, to: number) => rms(samples.subarray(from * RATE, to * RATE))
    expect(at(1.2, 1.8)).toBeGreaterThan(at(0, 0.55) * 2.5)
    const others = CATCHING.filter((name) => name !== 'grownUp')
    expect(closest(facesOf(['grownUp', ...others, ...STAIR, ...ORRERY])).filter(([gap, pair]) => gap < 0.13 && pair.includes('grownUp'))).toEqual([])
  })

  it('has nothing sharp in it', () => {
    for (const name of [...STAIR, ...ORRERY, 'grownUp'] as const) expect(shareAbove(spectrum(renderSound(name)), 8_000), name).toBeLessThan(0.01)
  })
})
