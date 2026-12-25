import { describe, expect, it } from 'vitest'
import { BEATS, CALM, calmMomentAt, endOf, momentAt, SETTLED, stepAt, SWAPS } from './timeline'

const FRAME = 1 / 60
const frames = (until: number) => Array.from({ length: Math.ceil(until / FRAME) }, (_, index) => index * FRAME)

describe('the rite', () => {
  it('lands after about five seconds and is over soon after', () => {
    expect(BEATS.land).toBeGreaterThan(4)
    expect(BEATS.land).toBeLessThan(5.5)
    expect(endOf(1)).toBeLessThan(7)
  })

  it('never changes shape more than three times in one second', () => {
    for (const from of frames(BEATS.land)) expect(SWAPS.filter((at) => at >= from && at < from + 1).length).toBeLessThanOrEqual(3)
  })

  it('turns to light before the shape changes and shows colours only as the new form', () => {
    expect(momentAt(SWAPS[0]).light).toBe(1)
    expect(momentAt(BEATS.light).form).toBe(0)
    expect(momentAt(BEATS.fall).form).toBe(1)
    for (const t of frames(9)) if (momentAt(t).colour > 0) expect(momentAt(t).form).toBe(1)
  })

  it('floats, falls and stands still in the end', () => {
    expect(momentAt(0.2).lift).toBe(0)
    expect(momentAt(BEATS.fall).lift).toBeGreaterThan(20)
    expect(momentAt(BEATS.land).lift).toBe(0)
    expect(momentAt(BEATS.land).shake).toBeGreaterThan(3)
    expect(SETTLED).toMatchObject({ form: 1, light: 1, colour: 1, lift: 0 })
    expect(SETTLED.shake).toBeCloseTo(0)
    expect(SETTLED.wide).toBeCloseTo(1)
  })

  it('never brightens or darkens in a jump before the landing', () => {
    let last = momentAt(0).veil
    for (const t of frames(BEATS.land)) {
      const { veil } = momentAt(t)
      expect(Math.abs(veil - last)).toBeLessThan(0.05)
      last = veil
    }
  })
})

describe('the words after it', () => {
  it('come one by one and never go away', () => {
    const steps = frames(12).map((t) => stepAt(t, 4, false))
    expect(steps[0]).toEqual({ named: false, news: 0, done: false })
    steps.slice(1).forEach((step, index) => {
      const gained = step.news - steps[index]!.news
      expect(gained === 0 || gained === 1).toBe(true)
      expect(step.named || !steps[index]!.named).toBe(true)
    })
    expect(stepAt(endOf(4), 4, false)).toEqual({ named: true, news: 4, done: true })
  })

  it('wait for the landing', () => {
    expect(stepAt(BEATS.land, 4, false).named).toBe(false)
  })
})

describe('the calm version', () => {
  it('only fades and then says everything at once', () => {
    expect(stepAt(0, 4, true).done).toBe(false)
    expect(stepAt(CALM.fade, 4, true)).toEqual({ named: true, news: 4, done: true })
    for (const t of frames(2)) expect(calmMomentAt(t)).toMatchObject({ lift: 0, shake: SETTLED.shake })
    expect(calmMomentAt(0).form).toBe(0)
    expect(calmMomentAt(CALM.fade).form).toBe(1)
  })
})
