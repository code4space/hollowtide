import { describe, expect, it } from 'vitest'
import { ELEMENTS } from '../../../lib/game'
import { createPool, spawn, step } from './particles'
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
