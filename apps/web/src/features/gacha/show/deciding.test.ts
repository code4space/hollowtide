import { describe, expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { beatAt, planFor, stepsAt, thoughtAt } from './deciding'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const lengths = (known: boolean) => TIERS.map((tier) => planFor({ tier, known }).end)

describe('the moment before the answer', () => {
  it('takes longer the rarer the guest, and less for a kind that has been here', () => {
    expect(lengths(false)).toEqual([...lengths(false)].sort((a, b) => a - b))
    expect(lengths(false)[0]).toBeLessThan(1)
    expect(lengths(false)[7]).toBeGreaterThan(4)
    expect(lengths(false)[7]).toBeLessThan(6)
    expect(lengths(true)[0]).toBeLessThan(0.4)
    lengths(true).forEach((end, i) => expect(end).toBeLessThan(lengths(false)[i]!))
  })

  it('does not pretend to think about a moon, and hurries when the lead asks', () => {
    expect(planFor({ tier: 8, sure: true, steady: true }).thoughts).toHaveLength(0)
    expect(planFor({ tier: 8, steady: true }).end).toBeLessThan(0.5)
  })

  it('holds on when it could go either way', () => {
    const end = (chance: number) => planFor({ tier: 6, chance }).end
    expect(end(50)).toBeGreaterThan(end(10))
    expect(end(90)).toBe(end(10))
    // Nobody waits longer for a common one
    expect(planFor({ tier: 1, chance: 50 }).end).toBe(planFor({ tier: 1 }).end)
  })

  it('plays another scene every time, and always ends eye to eye', () => {
    const scenes = Array.from({ length: 24 }, (_, i) => planFor({ tier: 5, seed: `guest ${i}` }).thoughts.map(({ doubt }) => doubt))
    expect(new Set(scenes.map((scene) => scene.join())).size).toBeGreaterThan(8)
    for (const scene of scenes) expect(scene.at(-1)).toBe('looks')
  })

  it('counts its thoughts, and remembers where it stands', () => {
    const plan = planFor({ tier: 8, seed: 'somebody' })
    expect(beatAt(plan, 0)).toBe(1)
    expect(beatAt(plan, plan.end + 1)).toBe(plan.thoughts.length)
    const step = plan.thoughts.find(({ doubt }) => doubt === 'closer')!
    expect(stepsAt(plan, step.at) - stepsAt(plan, step.at - 0.01)).toBe(1)
    expect(thoughtAt(plan, step.at)?.doubt).toBe('closer')
  })
})
