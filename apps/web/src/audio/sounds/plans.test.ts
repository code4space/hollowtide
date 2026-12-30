import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { shortLoudness } from '../engine/master'
import { PLANS } from '../names'
import { onsets, peak } from '../testing/ear'
import { closest, portrait } from '../testing/portrait'
import { renderSound } from './bank'
import { DICE, TALLY_GAP } from './plans'

describe('the sounds of a plan', () => {
  it('differ from each other and from a kept vow', () => {
    expect(closest(new Map([...PLANS, 'vowKept' as const].map((name) => [name, portrait([renderSound(name)])]))).filter(([gap]) => gap < 0.15)).toEqual([])
  })

  it('lets the dice go round, landing where the picture lands them', () => {
    const roll = renderSound('diceRoll')
    expect(roll.length / RATE).toBeCloseTo(DICE.length, 3)
    expect(peak(roll.subarray(-Math.round(RATE * 0.02)))).toBeLessThan(0.002)
    for (const at of DICE.lands) expect(onsets(roll).some((heard) => Math.abs(heard - at) < 0.025), String(at)).toBe(true)
  })

  it('writes a dozen marks before the verdict', () => {
    const marks = renderSound('chalkTally')
    const [last, after] = [TALLY_GAP * 11, TALLY_GAP * 15]
    expect(peak(marks.subarray(Math.round(last * RATE), Math.round((last + 0.05) * RATE)))).toBeGreaterThan(0.05)
    expect(peak(marks.subarray(Math.round(after * RATE)))).toBeLessThan(0.05)
  })

  it('stays small next to a promise that was kept', () => {
    for (const name of PLANS) expect(shortLoudness(renderSound(name)), name).toBeLessThan(shortLoudness(renderSound('vowKept')) - 3)
  })
})
