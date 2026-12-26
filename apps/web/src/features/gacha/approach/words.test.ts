import { describe, expect, it } from 'vitest'
import type { Step } from './Round'
import { besideOf, leanOf, wordOf } from './words'

const step = (patch: Partial<Step>): Step => ({ verdict: 'good', off: 0, ...patch }) as Step

describe('what is said after a touch', () => {
  it('tells early from late, and never scolds a good touch', () => {
    expect(besideOf(step({ off: -90 }))).toBe('A touch early')
    expect(besideOf(step({ off: 240 }))).toBe('A touch late')
    expect(besideOf(step({ verdict: 'missed', off: 240 }))).toBe('Too late')
    expect(besideOf(step({ verdict: 'perfect', off: 20 }))).toBeNull()
  })
  it('speaks of the end of a long ring when that was the weaker half', () => {
    expect(besideOf(step({ off: 30, end: -120 }))).toBe('Let go a little early')
    expect(leanOf(step({ off: 30, end: -130 }))).toBe(-0.5)
  })
  it('knows a ring that went by from one that was tried', () => {
    expect(wordOf(step({ verdict: 'missed', off: null }))).toBe('Missed')
    expect(wordOf(step({ verdict: 'missed', off: 300 }))).toBe('Not quite')
  })
})
