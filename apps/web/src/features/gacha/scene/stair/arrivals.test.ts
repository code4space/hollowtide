import { describe, expect, it, vi } from 'vitest'
import type { Element, NatureId, Role, Tier } from '@hollowtide/contracts'
import { paper } from '../../../../test/stage'
import { viewFor } from '../../../../stage/view'
import type { Comer } from '../arrivals'
import { FEET, NARROW, SEAT, spotIn } from '../layout'
import { HOLLOW, STILL, type Body } from '../ways'
import { RISING_NAMES, risingNamed, risingNameOf, risingOf } from './arrivals'

// Pools are pictures of their own
vi.mock('./ripples', async (original) => ({ ...(await original<object>()), drawPool: vi.fn() }))

const comer = (tier: Tier, patch: Partial<{ elements: Element[]; role: Role; nature: NatureId; grown: Comer['grown'] }> = {}): Comer =>
  ({ sprite: 'testkin', elements: ['tide'], role: 'Support', tier, nature: 'sleepy', grown: null, ...patch }) as Comer
const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const WAY = Array.from({ length: 101 }, (_, i) => i / 100)
const SCREENS = [[320, 568], [375, 720], [780, 360], [844, 390], [1024, 600], [1366, 768], [2560, 1080]] as const
// Dots from the smallest guest to the largest
const HEIGHTS = [38, 66, 92]

describe('who comes how out of the water', () => {
  it('tells the great ones apart by their tier alone', () => {
    for (const patch of [{}, { role: 'Tanker' as const }, { nature: 'playful' as const }, { elements: ['frost' as const] }]) {
      expect(risingNameOf(comer(7, patch))).toBe('column')
      expect(risingNameOf(comer(8, patch))).toBe('helix')
    }
  })
  it('lets somebody grown come in a way nobody else has', () => {
    for (const tier of TIERS) expect(risingNameOf(comer(tier, { grown: {} as Comer['grown'] }))).toBe('unfold')
    for (const tier of TIERS) expect(risingNameOf(comer(tier))).not.toBe('unfold')
  })
  it('goes by role, element and nature in between', () => {
    expect(risingNameOf(comer(5, { role: 'Tanker', elements: ['frost'] }))).toBe('heave')
    expect(risingNameOf(comer(5, { elements: ['frost'] }))).toBe('floe')
    expect(risingNameOf(comer(5, { nature: 'shy' }))).toBe('peek')
    expect(risingNameOf(comer(5, { role: 'Combat' }))).toBe('leap')
    expect(risingNameOf(comer(5))).toBe('bubble')
    expect(risingNameOf(comer(1))).toBe('plop')
  })
  it('shows at least six ways to somebody who comes back often', () => {
    const seen = TIERS.flatMap((tier) => (['Support', 'Tanker', 'Combat'] as const).flatMap((role) => (['sleepy', 'shy'] as const).map((nature) => risingNameOf(comer(tier, { role, nature })))))
    expect(new Set(seen).size).toBeGreaterThanOrEqual(6)
  })
})

describe.each(RISING_NAMES)('%s', (name) => {
  const rising = risingNamed(name)
  const bodyAt = (way: number, narrow: boolean, tall: number, room?: number): Body => ({ ...STILL, ...rising.body(way, SEAT, narrow, tall, room) })

  it('starts out of sight and ends on the stone', () => {
    const first = bodyAt(0, false, 60)
    expect(!first.show || (first.sink ?? 0) > 80 || (first.tall ?? 1) < 0.1).toBe(true)
    for (const narrow of [false, true]) {
      const last = bodyAt(1, narrow, 60)
      expect(last).toMatchObject({ show: true })
      for (const [found, wanted] of [[last.x, SEAT[0]], [last.y, SEAT[1]], [last.lift, 0], [last.sink ?? 0, 0], [last.lean ?? 0, 0], [last.lit?.share ?? 0, 0]] as const) expect(found).toBeCloseTo(wanted)
      expect(last.tall ?? 1).toBeCloseTo(1)
      expect(last.wide ?? 1).toBeCloseTo(1)
    }
  })

  it.each(SCREENS)('keeps its head inside a view of %i x %i', (width, height) => {
    const view = viewFor(width, height)
    const room = spotIn(view)[1] + FEET + SEAT[1]
    for (const tall of HEIGHTS) for (const way of WAY) {
      const { show, y, lift, sink = 0, tall: size = 1 } = bodyAt(way, view.width < NARROW, tall, room)
      if (show && sink < tall) expect(room + y - SEAT[1] - lift - (tall - sink) * size, `${name} at ${way}, ${tall} dots tall`).toBeGreaterThanOrEqual(0)
    }
  })

  it('draws only where something can be drawn', () => {
    const { context, calls } = paper()
    for (const narrow of [false, true]) for (const way of WAY) {
      const trace = { ctx: context, x: 200, y: 160, half: 30, tall: 66, way, time: way * 2, seat: SEAT, narrow, room: 140 }
      rising.behind?.(trace)
      rising.before?.(trace)
    }
    expect(calls.length).toBeGreaterThan(50)
  })

  it('is heard from the first drop to the landing', () => {
    const cues = rising.cues(2.4)
    const times = cues.map(({ at }) => at)
    expect(cues.length).toBeGreaterThan(1)
    expect(Math.min(...times)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...times)).toBeGreaterThan(2)
    expect(Math.max(...times)).toBeLessThanOrEqual(2.4)
  })

  it('raises the stone before anybody lands on it', () => {
    const [from, to] = rising.stone
    expect(from).toBeLessThan(to)
    expect(to).toBeLessThan(1)
  })
})

it('comes from the water, not from the door of another place', () => {
  for (const tier of TIERS) {
    const { x, y } = { ...STILL, ...risingOf(comer(tier)).body(0.5, SEAT, false, 60) }
    expect([x, y]).not.toEqual(HOLLOW)
  }
})
