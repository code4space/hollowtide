import { expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { beatAt, planFor } from './deciding'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const thinks = (tier: Tier) => planFor({ tier, sure: false, steady: false })

it('is over within two seconds, and only the greatest take longer', () => {
  for (const tier of TIERS) expect(thinks(tier).end <= 2).toBe(tier < 7)
  const ends = TIERS.map((tier) => thinks(tier).end)
  expect(ends).toEqual([...ends].sort((a, b) => a - b))
})

it('does not pretend to think about a moon, and hurries for a known face', () => {
  expect(planFor({ tier: 8, sure: true, steady: true }).beats).toBe(0)
  expect(planFor({ tier: 8, sure: false, steady: true }).end).toBeLessThan(0.5)
})

it('counts its beats from one to the last', () => {
  const plan = thinks(6)
  expect(beatAt(plan, 0)).toBe(1)
  expect(beatAt(plan, plan.end + 1)).toBe(plan.beats)
})
