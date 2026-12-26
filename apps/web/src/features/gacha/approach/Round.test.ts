import { describe, expect, it } from 'vitest'
import type { Pace, RingView } from '@hollowtide/contracts'
import { seeded } from '../../../stage/canvas'
import { coveredAt, radiusAt } from './closing'
import { judgeTouches } from './judge'
import { BREATH, Round, type Step } from './Round'

const ring = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 1000, meets, perfect: 100, good: 250, pace: 'even', decoy: false, hold: null, ...patch })
const RINGS = [ring(1700), ring(2700, { decoy: true }), ring(3700)]
const START = 5000

function begun(rings = RINGS) {
  const steps: Step[] = []
  const round = new Round(rings, (step) => steps.push(step))
  round.begin(START)
  // Moments of the approach, told in the time of the page
  const at = (t: number) => START + BREATH + t
  return { round, steps, at }
}

describe('an approach in time', () => {
  it('judges by the moment of the touch, not by the frame', () => {
    const { round, steps, at } = begun()
    // The frame is already past the ring when the event arrives
    round.tick(at(1700 + 250 + 20))
    expect(steps).toHaveLength(0)
    expect(round.touch(at(1790))).toBe(true)
    expect(steps).toEqual([{ ring: 0, verdict: 'perfect', off: 90 }])
  })

  it('tells a miss once the ring is gone, and a decoy as left alone', () => {
    const { round, steps, at } = begun()
    round.tick(at(2100))
    expect(steps).toEqual([{ ring: 0, verdict: 'missed', off: null }])
    round.tick(at(3100))
    expect(steps.at(-1)).toEqual({ ring: 1, verdict: 'ignored', off: null })
    expect(round.over).toBe(false)
    round.touch(at(3950))
    expect(round.over).toBe(true)
    expect(round.result).toEqual({ touches: [3950], verdicts: ['missed', 'ignored', 'good'] })
  })

  it('is deaf while everybody breathes in, and between two rings', () => {
    const { round, steps } = begun()
    expect(round.touch(START + 100)).toBe(false)
    expect(round.touch(START + BREATH + 900)).toBe(false)
    expect(steps).toHaveLength(0)
    expect(round.result.touches).toEqual([])
  })

  it('knows too early from too late', () => {
    const { round, steps, at } = begun()
    round.touch(at(1300))
    expect(steps[0]).toMatchObject({ verdict: 'missed', off: -400 })
  })

  it('forgives the next ring a touch that came too late, but only once', () => {
    const rings = [ring(1700), ring(2300), ring(3700)]
    const late = begun(rings)
    late.round.touch(late.at(1960))
    expect(late.steps).toEqual([{ ring: 0, verdict: 'missed', off: 260 }])
    late.round.touch(late.at(2300))
    expect(late.steps.at(-1)).toMatchObject({ ring: 1, verdict: 'perfect' })
    expect(late.round.result.touches).toEqual([1960, 2300])

    const hasty = begun(rings)
    hasty.round.touch(hasty.at(1960))
    hasty.round.touch(hasty.at(1980))
    expect(hasty.steps.at(-1)).toMatchObject({ ring: 1, verdict: 'missed', off: -320 })
    expect(judgeTouches(rings, hasty.round.result.touches)).toEqual(['missed', 'missed', 'missed'])
  })

  const LONG = [ring(1700, { hold: 700 }), ring(3700)]

  it('keeps a long ring in the hand until it is let go', () => {
    const { round, steps, at } = begun(LONG)
    round.touch(at(1720))
    expect(round.held).toMatchObject({ ring: 0, began: 1720, beginning: 'perfect' })
    round.tick(at(2300))
    // A second finger changes nothing
    expect(round.touch(at(2310))).toBe(false)
    round.release(at(2450))
    expect(steps).toEqual([{ ring: 0, verdict: 'perfect', off: 20, end: 50 }])
    expect(round.result.touches).toEqual([[1720, 2450]])
  })

  it('takes a long ring away from whoever never lets go', () => {
    const { round, steps, at } = begun(LONG)
    round.touch(at(1700))
    round.tick(at(2400 + 250 + 100))
    expect(round.held).toBeNull()
    expect(steps).toHaveLength(1)
    expect(judgeTouches(LONG, round.result.touches)[0]).toBe(steps[0]!.verdict)
  })

  it('does not begin to hold beside the light', () => {
    const { round, steps, at } = begun(LONG)
    round.touch(at(1300))
    expect(round.held).toBeNull()
    round.release(at(2400))
    expect(steps).toEqual([{ ring: 0, verdict: 'missed', off: -400 }])
  })

  it('starts over with nothing against the player', () => {
    const { round, at } = begun()
    round.touch(at(2700))
    round.begin(START + 60_000)
    expect(round.told).toHaveLength(0)
    expect(round.result.touches).toEqual([])
    expect(round.timeAt(START + 60_000 + BREATH)).toBe(0)
  })

  // Whatever is tapped, the page and the server agree
  it('always ends with the verdicts the server will find', () => {
    const random = seeded(7)
    for (let game = 0; game < 300; game++) {
      let meets = 1200
      // Close ones too, where late and early are easily confused
      const gap = game % 2 ? 450 : 800
      const rings = Array.from({ length: 5 }, (_, i) => ring((meets += gap + random() * 700), i > 0 && random() < 0.3 ? { decoy: true } : { hold: random() < 0.4 ? 250 + random() * 300 : null }))
      const { round, steps, at } = begun(rings)
      const taps = Array.from({ length: Math.floor(random() * 14) }, () => random() * (meets + 500)).sort((a, b) => a - b)
      for (let t = 0; t < meets + 1200; t += 16) {
        while (taps.length && taps[0]! <= t) {
          const tap = taps.shift()!
          if (round.held) round.release(at(tap))
          else round.touch(at(tap))
        }
        round.tick(at(t))
      }
      const { touches, verdicts } = round.result
      expect(steps.map(({ verdict }) => verdict)).toEqual(verdicts)
      expect(judgeTouches(rings, touches)).toEqual(verdicts)
      expect(touches.length).toBeLessThanOrEqual(rings.length * 2)
    }
  })
})

describe('a ring on its way', () => {
  const PACES: Pace[] = ['even', 'rush', 'linger', 'sway']
  const reach = { glow: 40, far: 120 }

  it.each(PACES)('lies on the glow exactly when it meets it: %s', (pace) => {
    const one = ring(1700, { pace })
    expect(radiusAt(one, one.opens, reach)).toBe(120)
    expect(radiusAt(one, one.meets, reach)).toBeCloseTo(40, 6)
    // No jump there, so the eye can follow it through
    expect(coveredAt(one, 1701) - coveredAt(one, 1700)).toBeCloseTo(coveredAt(one, 1700) - coveredAt(one, 1699), 2)
    expect(radiusAt(one, one.meets + 100, reach)).toBeLessThan(40)
  })

  it('feels different for every pace halfway', () => {
    const half = PACES.map((pace) => Math.round(radiusAt(ring(1700, { pace }), 1000, reach)))
    expect(new Set(half).size).toBe(PACES.length)
  })
})
