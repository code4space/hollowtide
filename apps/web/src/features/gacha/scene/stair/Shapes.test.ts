import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ShadowView } from '@hollowtide/contracts'
import { Shadows } from './Shapes'

vi.mock('../../../../stage/creature', async (original) => ({ ...(await original<object>()), loadCreature: () => new Promise(() => undefined) }))

const COURSE = { loops: [[-82, 10], [82, 10]], loop: [13, 5], size: 1 } as const
const shadow = (index: 0 | 1, sprite: string) => ({ index, sprite, elements: ['tide'] }) as unknown as ShadowView
const PAIR = [shadow(0, 'brinepup'), shadow(1, 'lurelet')]
const LONG = 30

describe('two shadows', () => {
  let shadows: Shadows
  const pass = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) shadows.step(0.05) }
  beforeEach(() => {
    shadows = new Shadows()
    shadows.look(COURSE)
  })

  it('are told apart by their side, and keep their place for the page', () => {
    expect(shadows.spots).toEqual([])
    shadows.show(PAIR)
    const before = shadows.spots
    expect(before).toEqual([[-82, 10], [82, 10]])
    pass(LONG)
    expect(shadows.spots).toEqual(before)
    expect(shadows.here).toBe(true)
  })

  it('stay when the page shows them again', () => {
    shadows.show(PAIR)
    pass(2)
    const swimming = Reflect.get(shadows, 'swimmers') as unknown
    shadows.show([...PAIR])
    expect(Reflect.get(shadows, 'swimmers')).toBe(swimming)
  })

  it('come up out of the shaft, and never leave their course', () => {
    shadows.show(PAIR)
    const swimmers = Reflect.get(shadows, 'swimmers') as Parameters<Shadows['placeOf']>[0][]
    shadows.step(0.5)
    expect(shadows.placeOf(swimmers[0]!).size).toBeLessThan(0.6)
    for (let t = 0; t < LONG; t += 0.05) {
      shadows.step(0.05)
      const [left, right] = swimmers.map((swimmer) => shadows.placeOf(swimmer))
      expect(right!.x - left!.x).toBeGreaterThanOrEqual(0)
      for (const { x, y } of [left!, right!]) {
        expect(Math.abs(x)).toBeLessThanOrEqual(82 + 13.01)
        expect(y).toBeLessThanOrEqual(15.01)
      }
    }
    expect(shadows.placeOf(swimmers[1]!).x).toBeGreaterThan(60)
  })

  it('let one of them rise, and the other sink', () => {
    shadows.show(PAIR)
    pass(3)
    const [called, other] = [...(Reflect.get(shadows, 'swimmers') as Parameters<Shadows['placeOf']>[0][])]
    expect(shadows.call('brinepup')).toBe(true)
    expect(shadows.here).toBe(false)
    expect(shadows.spots).toEqual([])
    pass(1.1)
    expect(Math.abs(shadows.placeOf(called!).x)).toBeLessThan(4)
    expect(shadows.placeOf(called!).size).toBeGreaterThan(0.8)
    expect(shadows.placeOf(other!).size).toBeLessThan(0.3)
    pass(1)
    expect(Reflect.get(shadows, 'swimmers')).toEqual([])
  })

  it('answer nobody who calls a stranger', () => {
    shadows.show(PAIR)
    expect(shadows.call('hollowulf')).toBe(false)
    expect(shadows.here).toBe(true)
  })

  it('sink once the page has no pair any more', () => {
    shadows.show(PAIR)
    pass(3)
    shadows.show(null)
    expect(shadows.here).toBe(false)
    pass(2)
    expect(Reflect.get(shadows, 'swimmers')).toEqual([])
  })

  it('are simply there with reduced motion, and simply gone', () => {
    shadows.show(PAIR)
    shadows.settle()
    const [first] = Reflect.get(shadows, 'swimmers') as Parameters<Shadows['placeOf']>[0][]
    expect(shadows.placeOf(first!).size).toBeGreaterThan(0.85)
    shadows.call('brinepup')
    shadows.settle()
    expect(Reflect.get(shadows, 'swimmers')).toEqual([])
  })
})
