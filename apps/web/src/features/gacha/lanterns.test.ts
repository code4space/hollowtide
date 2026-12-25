import { expect, it } from 'vitest'
import { drawsLeft, lanternStates, LANTERNS } from './lanterns'

const way = (drawsSinceRare: number, guaranteedAt = 30) => ({ drawsSinceRare, guaranteedAt })

it('starts dark and never lights more than was earned', () => {
  expect(lanternStates(way(0)).every((state) => state === 0)).toBe(true)
  for (let draws = 0; draws <= 30; draws++) {
    const lit = lanternStates(way(draws)).reduce((sum, state) => sum + state, 0)
    expect(lit).toBeLessThanOrEqual((draws / 30) * LANTERNS * 3 + 0.01)
  }
})

it('fills one third of a lantern with every draw', () => {
  expect(lanternStates(way(4))).toEqual([3, 1, 0, 0, 0, 0, 0, 0, 0, 0])
  expect(lanternStates(way(30))).toEqual(Array(LANTERNS).fill(3))
})

it('counts the draws that are left', () => {
  expect(drawsLeft(way(17))).toBe(13)
  expect(drawsLeft(way(30))).toBe(1)
})
