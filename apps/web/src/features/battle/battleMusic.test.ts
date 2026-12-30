import { describe, expect, it } from 'vitest'
import { makeBattle } from '../../test/fixtures'
import { dive, toPhase, viewOf } from '../../../tools/deep/fight'
import { openingFrames } from './timeline'
import { intensityOf, isHushed, trackFor } from './useBattleMusic'

describe('the music of a Sleeper', () => {
  const phases = [1, 2, 3].map((phase) => viewOf(toPhase(dive({ id: 'harrowhull' }).state, phase)))

  it('is its own, and one layer more with each phase', () => {
    expect(phases.map((battle) => trackFor(battle, false))).toEqual(['harrowhull', 'harrowhull', 'harrowhull'])
    expect(phases.map(intensityOf)).toEqual([0, 1, 2])
  })

  it('begins when it wakes', () => {
    const frames = openingFrames(phases[0]!)
    expect(isHushed(frames[0])).toBe(true)
    expect(isHushed(frames.at(-1))).toBe(false)
    expect(isHushed(undefined)).toBe(false)
  })

  it('leaves everybody else as they were', () => {
    expect(trackFor(makeBattle(), false)).toBe('battle')
    expect(trackFor(makeBattle({ mode: 'trial' }), false)).toBe('rival')
    expect(intensityOf(makeBattle())).toBe(0)
  })
})
