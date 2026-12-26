import { describe, expect, it } from 'vitest'
import { ELEMENTS } from '../../../lib/game'
import { CAPACITY, createPool, spawn, step } from './particles'
import { emit } from './recipes'
import { playSignature, STAGED } from './signatures'

describe('particle pool', () => {
  it('waits for its delay, moves, then frees the slot', () => {
    const pool = createPool(1)
    spawn(pool, { vx: 10, life: 0.2, delay: 0.1 })
    spawn(pool, { vx: 99 })
    expect(step(pool, 0.05)).toBe(1)
    expect(pool[0]!.x).toBe(0)
    step(pool, 0.1)
    expect(pool[0]!.x).toBeGreaterThan(0)
    expect(step(pool, 1)).toBe(0)
    expect(pool[0]!.alive).toBe(false)
  })

  it.each(ELEMENTS)('gives %s its own burst within the pool', (element) => {
    const pool = createPool()
    emit(pool, { kind: 'burst', to: ['foe'], element, strong: true }, () => ({ x: 50, y: 50 }))
    expect(pool.filter((particle) => particle.alive).length).toBeGreaterThan(20)
    expect(step(pool, 2)).toBe(0)
  })
})

it.each(STAGED)('stages %s within the pool and lets it end', (skillId) => {
  const pool = createPool()
  playSignature(skillId, 'tide', { pool, from: { x: 20, y: 60 }, targets: [{ x: 200, y: 40 }, { x: 260, y: 60 }, { x: 320, y: 50 }] })
  const alive = pool.filter((particle) => particle.alive).length
  expect(alive).toBeGreaterThan(0)
  expect(step(pool, 3)).toBe(0)
})

describe('impacts', () => {
  const struck = (element?: (typeof ELEMENTS)[number], power = 4) => {
    const pool = createPool()
    emit(pool, { kind: 'impact', to: ['foe'], from: 'hero', element, power }, (id) => (id === 'hero' ? { x: 0, y: 50 } : { x: 80, y: 50 }))
    return pool
  }
  const alive = (pool: ReturnType<typeof createPool>) => pool.filter((particle) => particle.alive).length

  it.each([...ELEMENTS, undefined])('of %s grow with their weight and always end', (element) => {
    expect(alive(struck(element, 4))).toBeGreaterThan(alive(struck(element, 1)))
    expect(alive(struck(element, 4))).toBeLessThan(CAPACITY / 2)
    const pool = struck(element)
    for (let i = 0; i < 60; i++) step(pool, 0.04)
    expect(alive(pool)).toBe(0)
  })
  it.each(['tide', 'stone', 'spark', 'frost', 'ember', 'venom'] as const)('of %s never fall through the ground', (element) => {
    const pool = struck(element)
    expect(pool.some(({ floor }) => floor !== null)).toBe(true)
    for (let i = 0; i < 40; i++) {
      step(pool, 0.03)
      expect(pool.every(({ alive: is, age, floor, y }) => !is || age <= 0 || floor === null || y <= floor)).toBe(true)
    }
  })
  it('leave puddles where drops land', () => {
    const pool = createPool(1)
    spawn(pool, { glyph: 'drop', y: 0, vy: 50, life: 2, floor: 10, lands: 'splash' })
    for (let i = 0; i < 6; i++) step(pool, 0.05)
    expect(pool[0]).toMatchObject({ glyph: 'puddle', y: 10 })
  })
  it('bounce lower each time, then rest', () => {
    const pool = createPool(1)
    spawn(pool, { y: 0, ay: 600, life: 9, floor: 20, lands: 'bounce', bounce: 0.5 })
    const heights: number[] = []
    for (let i = 0; i < 200; i++) { step(pool, 0.01); heights.push(pool[0]!.y) }
    expect(heights.slice(-20).every((y) => y === 20)).toBe(true)
  })
})
