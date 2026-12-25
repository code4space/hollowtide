import { describe, expect, it, vi } from 'vitest'
import { groundOf, isFree } from '../ground'
import type { Surface } from '../land'
import { Paths } from '../paths'
import { Walker } from './walker'

const ground = groundOf(['shore', 'grove', 'cave', 'jetty'])
const STILL = { x: 0, y: 0 }
const RIGHT = { x: 1, y: 0 }
const run = (walker: Walker, seconds: number, rate: number, held = STILL) => {
  for (let i = 0; i < Math.round(seconds * rate); i++) walker.step(1 / rate, ground, held)
}

describe('walking', () => {
  it('covers the same ground at 60 and at 120 Hz', () => {
    const [slow, fast] = [new Walker(1150, 372), new Walker(1150, 372)]
    run(slow, 1.5, 60, RIGHT)
    run(fast, 1.5, 120, RIGHT)
    expect(slow.x).toBeGreaterThan(1300)
    expect(Math.abs(slow.x - fast.x)).toBeLessThan(2)
  })

  it('starts and stops softly', () => {
    const walker = new Walker(1150, 372)
    walker.step(1 / 60, ground, RIGHT)
    const first = walker.speed
    run(walker, 0.5, 60, RIGHT)
    expect(first).toBeLessThan(walker.speed / 3)
    run(walker, 0.05, 60)
    expect(walker.speed).toBeGreaterThan(10)
    run(walker, 1, 60)
    expect(walker.speed).toBe(0)
    expect(walker.act).toBe('stand')
  })

  it('goes no faster along a diagonal', () => {
    const walker = new Walker(1200, 350)
    run(walker, 0.4, 60, { x: 1, y: 1 })
    expect(walker.speed).toBeLessThan(123)
  })

  it.each([5, 8, 20, 60])('stays out of the boat at %i frames a second', (rate) => {
    const walker = new Walker(1024, 360)
    for (let i = 0; i < rate * 3; i++) {
      walker.step(1 / rate, ground, { x: 0, y: -1 })
      expect(isFree(ground, walker.x, walker.y)).toBe(true)
    }
    expect(walker.y).toBeGreaterThan(330)
  })

  it('tells what it stepped on', () => {
    const steps: Surface[] = []
    run(new Walker(1150, 372, (surface) => steps.push(surface)), 2, 60, RIGHT)
    expect(steps.length).toBeGreaterThan(5)
    expect(new Set(steps)).toEqual(new Set(['sand']))
  })
})

describe('a path', () => {
  it.each([5, 60, 120])('ends exactly where it was told to at %i frames a second', (rate) => {
    const walker = new Walker(1010, 356)
    const arrived = vi.fn()
    const path = new Paths(ground).route(walker.at, [1452, 346])!
    walker.walk(path, arrived)
    run(walker, 12, rate)
    expect(arrived).toHaveBeenCalledTimes(1)
    expect(Math.hypot(walker.x - 1452, walker.y - 346)).toBeLessThan(4)
  })

  it('is forgotten as soon as a key is held', () => {
    const walker = new Walker(1200, 372)
    const arrived = vi.fn()
    walker.walk([[1400, 372]], arrived)
    run(walker, 0.2, 60)
    run(walker, 0.2, 60, { x: -1, y: 0 })
    run(walker, 3, 60)
    expect(walker.walking).toBe(false)
    expect(arrived).not.toHaveBeenCalled()
  })
})

describe('an act', () => {
  it('ends once, and holds the feet meanwhile', () => {
    const walker = new Walker(1200, 372)
    const done = vi.fn()
    walker.perform('search', done)
    run(walker, 1, 60, RIGHT)
    expect(walker.x).toBe(1200)
    expect(done).not.toHaveBeenCalled()
    run(walker, 1, 60)
    expect(done).toHaveBeenCalledTimes(1)
    expect(walker.act).toBe('stand')
  })

  it('answers the first one if a second begins', () => {
    const walker = new Walker(1200, 372)
    const [first, second] = [vi.fn(), vi.fn()]
    walker.perform('search', first)
    walker.perform('care', second)
    expect(first).toHaveBeenCalledTimes(1)
    run(walker, 2, 60)
    expect(second).toHaveBeenCalledTimes(1)
  })
})
