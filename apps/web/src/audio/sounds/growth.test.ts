import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { shortLoudness } from '../engine/master'
import { GROWING, MATE, RITES, TRIALS, type SoundName } from '../names'
import { centroid, onsets, peak, rms, spectrum } from '../testing/ear'
import { closest, lasting, portrait } from '../testing/portrait'
import { renderSound } from './bank'

const RINGS = ['ringPerfect', 'ringGood', 'ringEarly', 'ringLate', 'ringPatient', 'ringStartle'] as const
const loud = (name: SoundName) => shortLoudness(renderSound(name))
const alike = (names: readonly SoundName[], limit: number) => closest(new Map(names.map((name) => [name, portrait([renderSound(name)])]))).filter(([gap]) => gap < limit)
const between = (name: SoundName, from: number, to: number) => rms(renderSound(name).subarray(from * RATE, to * RATE))
const near = (name: SoundName, at: number) => onsets(renderSound(name)).some((onset) => Math.abs(onset - at) < 0.05)

describe('the answers of the rings', () => {
  it('are clearly different', () => {
    expect(alike(RINGS, 0.22)).toEqual([])
  })

  it('stay short, since they are heard hundreds of times', () => {
    for (const name of RINGS) expect(lasting(renderSound(name)), name).toBeLessThan(0.75)
  })

  it('praise louder than they correct, and thank for patience most quietly', () => {
    for (const name of ['ringEarly', 'ringLate', 'ringPatient'] as const) expect(loud(name), name).toBeLessThan(loud('ringPerfect'))
    expect(loud('ringPatient')).toBeLessThan(Math.min(loud('ringEarly'), loud('ringLate')) - 1.5)
  })
})

describe('growing', () => {
  it('has a sound of its own for every step', () => {
    expect(alike([...GROWING, 'echoIn', 'levelUp', 'grow'], 0.14)).toEqual([])
  })

  it('strikes the coin when the die has come down', () => {
    expect(between('rankCoin', 0.13, 0.19)).toBeGreaterThan(between('rankCoin', 0, 0.12) * 4)
  })

  it('celebrates the end of a way more than a step on it', () => {
    expect(loud('mastery')).toBeGreaterThan(loud('rankCoin') + 1)
    expect(lasting(renderSound('radiant'))).toBeGreaterThan(lasting(renderSound('starLit')) * 1.6)
    expect(between('radiant', 0.95, 1.5)).toBeGreaterThan(between('radiant', 0, 0.8) * 1.4)
  })
})

describe('trials', () => {
  it('do not sound like each other', () => {
    expect(alike(TRIALS, 0.18)).toEqual([])
  })

  it('answers the drop in the still water, lower than it fell', () => {
    const water = renderSound('stillWater')
    const colour = (from: number) => centroid(spectrum(water.subarray(from * RATE, (from + 0.3) * RATE)))
    expect(near('stillWater', 0.62)).toBe(true)
    expect(colour(0.62)).toBeLessThan(colour(0) * 0.85)
  })

  it('is kinder about a broken vow than about a kept one is loud', () => {
    expect(loud('vowBroken')).toBeLessThan(loud('vowKept'))
  })
})

describe('great changes', () => {
  it('gather until everything holds its breath, 3 seconds after the first light', () => {
    const [start, middle, crest] = [between('greatLight', 0.3, 0.8), between('greatLight', 1.4, 1.9), between('greatLight', 2.4, 2.9)]
    expect(middle).toBeGreaterThan(start)
    expect(crest).toBeGreaterThan(middle * 1.3)
    expect(between('greatLight', 3.3, 3.48)).toBeLessThan(crest * 0.12)
  })

  it('land at once', () => {
    expect(between('greatLand', 0, 0.2)).toBeGreaterThan(between('greatLand', 1, 1.4) * 2)
  })

  it('have a phrase for Breadnought, Telescopard and Nyumbra that belongs to nobody else', () => {
    expect(alike([...RITES, 'evolve', 'reflection', 'mastery', 'radiant', 'grownUp'], 0.14)).toEqual([])
  })

  it('open the lens of Telescopard, and draw the string of Nyumbra, on their beat', () => {
    expect(near('riteTelescopard', 2.29)).toBe(true)
    expect(between('riteTelescopard', 2.3, 2.6)).toBeGreaterThan(between('riteTelescopard', 1.9, 2.25) * 4)
    expect(near('riteNyumbra', 1.52)).toBe(true)
  })
})

describe('the first mate', () => {
  it('says four things that cannot be mixed up, and says them briefly', () => {
    expect(alike(MATE, 0.22)).toEqual([])
    for (const name of MATE) {
      expect(lasting(renderSound(name)), name).toBeLessThan(1.3)
      expect(peak(renderSound(name)), name).toBeLessThan(0.5)
    }
  })
})
