import { describe, expect, it, vi } from 'vitest'
import { whoIs } from '../../../life/who'
import { MillCrew } from '../scene/crew'
import type { HandKit, Posted } from '../scene/hand'
import { PLANS, settingOf, treadOf } from '../scene/plan'
import { pupil, second } from './millView'

const post = (who: typeof pupil, patch: Partial<Posted> = {}): Posted => ({
  id: `s-${who.id}`, program: 'wheel', ready: false, element: who.species.elements[0]!, being: { id: who.id, sprite: who.species.sprite, who: whoIs(who) }, ...patch,
})
function gather(posted: Posted[], plan = PLANS.wide) {
  const sing = vi.fn()
  const kit = { sheets: { heightOf: () => 60 }, bits: { mark: vi.fn() }, panOf: () => 0, sing } as unknown as HandKit
  const crew = new MillCrew(kit)
  crew.invite(posted, plan, false)
  const run = (seconds: number, calm = false) => {
    let rolled = 0
    for (let at = 0; at < seconds * 30; at++) rolled += crew.step(1 / 30, plan, calm)
    return rolled
  }
  return { crew, run, sing, plan }
}

describe('the crew of the mill', () => {
  it('turns the wheel as fast as the feet on it, and not at all without them', () => {
    const { crew, run } = gather([post(pupil)])
    const pace = crew.hands[0]!.speed
    expect(run(2)).toBeCloseTo(pace * 2, 0)
    crew.invite([], PLANS.wide, false)
    run(6)
    expect(crew.turning).toBe(false)
    expect(run(1)).toBe(0)
  })

  it('stands still for whoever asked for less motion', () => {
    const { crew, run } = gather([post(pupil)])
    expect(run(1, true)).toBe(0)
    expect(crew.turning).toBe(false)
  })

  it('stays silent while there are only errands and songs', () => {
    const { crew, run, sing } = gather([post(pupil, { program: 'errands' }), post(second, { program: 'songs' })])
    const from = crew.hands[0]!.x
    expect(run(4)).toBe(0)
    expect(crew.hands[0]!.x).not.toBe(from)
    expect(sing).toHaveBeenCalled()
    expect(sing.mock.calls[0]![2]).toBe('frost')
  })

  it('keeps everybody in the lane, there and back again', () => {
    const { crew, run, plan } = gather([post(pupil, { program: 'errands' })])
    const seen = new Set<string>()
    for (let i = 0; i < 90; i++) {
      run(1)
      const [hand] = crew.hands
      seen.add(hand!.ware === 'empty' ? 'empty' : 'full')
      expect(hand!.x).toBeGreaterThan(plan.lane.left - 12)
      expect(hand!.x).toBeLessThan(plan.lane.right + 12)
    }
    expect([...seen].sort()).toEqual(['empty', 'full'])
  })

  it('lets a newcomer walk from its stool up to the wheel, and come down when it is done', () => {
    const { crew, run, plan } = gather([])
    crew.invite([post(pupil)], plan, false)
    const [hand] = crew.hands
    expect([hand!.x, hand!.y]).toEqual([...plan.stools[0]!])
    run(20)
    expect(hand!.onWheel).toBe(true)
    expect(hand!.z).toBeGreaterThan(plan.land.wheel.radius)
    crew.invite([post(pupil, { ready: true })], plan, false)
    run(20)
    expect(hand!.stage).toBe('waits')
    expect(hand!.z).toBeCloseTo(0)
    expect(Math.hypot(hand!.x - plan.stools[0]![0], hand!.y - plan.stools[0]![1])).toBeLessThan(4)
  })
})

describe('the plan', () => {
  it('has room for everybody the mill can hold, wide and tall', () => {
    for (const plan of Object.values(PLANS)) {
      expect(plan.stools).toHaveLength(4)
      expect(plan.perches).toHaveLength(4)
      const feet = Array.from({ length: 4 }, (_, index) => treadOf(plan, index, 4))
      expect(new Set(feet.map(({ x }) => Math.round(x))).size).toBe(4)
      for (const { y } of feet) expect(y).toBeLessThan(plan.land.wheel.y)
    }
  })

  it('lights more lamps with every step up', () => {
    const lamps = [1, 2, 3, 4, 5].map((level) => settingOf(PLANS.wide, level).lamps.length)
    expect(lamps).toEqual([1, 2, 2, 3, 4])
  })
})
