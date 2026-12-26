import { describe, expect, it } from 'vitest'
import { SmallStage } from './SmallStage'

// What approach.css needs above the light, and below it
const WORDS = 90
const FOOT = 80

describe('a stage of its own', () => {
  const placeIn = (width: number, height: number) => new SmallStage(undefined, null, () => true).look(document.createElement('canvas'), [width, height])

  it.each([[375, 430], [375, 400], [320, 330], [520, 430]])('leaves room above the light for words at %i by %i', (width, height) => {
    const { y, glow } = placeIn(width, height)
    expect(y - glow).toBeGreaterThanOrEqual(WORDS)
    expect(y + glow).toBeLessThanOrEqual(height - FOOT)
  })
  it.each([[680, 320], [680, 235]])('uses the whole height at %i by %i, where the words stand beside it', (width, height) => {
    const { y, glow } = placeIn(width, height)
    expect(y - glow).toBeGreaterThanOrEqual(0)
    expect(y + glow).toBeLessThanOrEqual(height)
    expect(glow).toBeGreaterThan(height * 0.3)
  })
})
