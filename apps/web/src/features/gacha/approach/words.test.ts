import { describe, expect, it } from 'vitest'
import type { Task } from './Drill'
import type { Step } from './Round'
import { besideOf, leanOf, lineFor, wordOf } from './words'
import { sharesOf, zoneAt } from './zones'

const step = (patch: Partial<Step>): Step => ({ verdict: 'good', off: 0, ...patch }) as Step
const RING = { meets: 1000, perfect: 100, good: 250 }

describe('what is said after a touch', () => {
  it('tells early from late, and never scolds a good touch', () => {
    expect(besideOf(step({ off: -90 }))).toBe('A touch early')
    expect(besideOf(step({ off: 240 }))).toBe('A touch late')
    expect(besideOf(step({ verdict: 'perfect', off: 20 }))).toBeNull()
  })
  it('names the zone that was touched, not a failure', () => {
    expect(wordOf(step({ verdict: 'missed', off: -300 }))).toBe('Not yet')
    expect(wordOf(step({ verdict: 'missed', off: 300 }))).toBe('Too late')
    expect(wordOf(step({ verdict: 'missed', off: null }))).toBe('Too late')
    expect(besideOf(step({ verdict: 'missed', off: null }))).toBe('It went by')
  })
  it('speaks of the end of a long ring when that was the weaker half', () => {
    expect(besideOf(step({ off: 30, end: -120 }))).toBe('Let go a little early')
    expect(leanOf(step({ off: 30, end: -250 }), RING)).toBe(-0.5)
  })
})

describe('the three zones', () => {
  it('follow one another, on the board and on the timeline', () => {
    expect([200, 600, 800, 1000, 1200, 1300].map((t) => zoneAt(RING, t))).toEqual(['far', 'early', 'good', 'perfect', 'good', 'late'])
    expect(sharesOf(RING)).toEqual({ gold: 10, green: 25 })
  })
})

describe('the words of the lesson', () => {
  const TASKS: Task[] = ['perfect', 'good', 'wait', 'thorns', 'hold']
  const MISTAKES: Partial<Step>[] = [{ verdict: 'missed', off: -400 }, { verdict: 'missed', off: 400 }, { verdict: 'missed', off: null }, { verdict: 'good', off: -150 }, { verdict: 'startled', off: 0 }]

  it('are one short sentence before the touch, and say what happened after it', () => {
    for (const task of TASKS) {
      expect(lineFor(task, 'watch', null).text.length).toBeLessThan(60)
      for (const mistake of MISTAKES) expect(lineFor(task, 'again', step(mistake)).text.length).toBeLessThan(60)
    }
    expect(lineFor('perfect', 'again', step({ off: -150 })).text).toBe('A little early. Try for the gold.')
    expect(lineFor('good', 'again', step({ verdict: 'perfect' })).text).toContain('That was the gold')
    expect(lineFor('hold', 'again', step({ end: -500 })).text).toContain('You let go too early')
  })
})
