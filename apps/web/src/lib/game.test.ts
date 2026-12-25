import { describe, expect, it } from 'vitest'
import { formatChance } from './game'

describe('formatChance', () => {
  it.each([
    [40, '40%'],
    [5.5, '5.5%'],
    [0.5, '0.5%'],
    [100, '100%'],
  ])('shows %s as %s', (chance, label) => {
    expect(formatChance(chance)).toBe(label)
  })
})
