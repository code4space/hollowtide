import { describe, expect, it } from 'vitest'
import { hitTarget, pickTarget, type Target } from './targets'

const make = (id: string, x: number, more: Partial<Target> = {}): Target => ({ id, kind: 'spot', name: id, verb: 'Search', x, y: 300, stand: [x, 320], reach: 44, ...more })

describe('the prompt', () => {
  it('shows nothing out of reach', () => {
    expect(pickTarget([make('pool', 100)], [300, 320], 1)).toBeNull()
  })

  it('takes the nearer of two', () => {
    expect(pickTarget([make('near', 110), make('far', 135)], [105, 320], -1)?.id).toBe('near')
  })

  it('takes the one you look at if both are as near', () => {
    const pair = [make('left', 80), make('right', 120)]
    expect(pickTarget(pair, [100, 320], 1)?.id).toBe('right')
    expect(pickTarget(pair, [100, 320], -1)?.id).toBe('left')
  })

  it('does not flicker between two', () => {
    const pair = [make('left', 80), make('right', 120)]
    for (const side of [1, -1]) for (const current of ['left', 'right']) expect(pickTarget(pair, [100, 320], side, current)?.id).toBe(current)
  })

  it('prefers a place that still hides something', () => {
    expect(pickTarget([make('searched', 100, { done: true }), make('fresh', 118)], [105, 320], 1)?.id).toBe('fresh')
  })

  it('prefers somebody unmet to a toy', () => {
    expect(pickTarget([make('fire', 100, { kind: 'toy' }), make('stranger', 125, { kind: 'stranger' })], [105, 320], -1)?.id).toBe('stranger')
  })
})

describe('a tap', () => {
  it('lands on the body, not only on the feet', () => {
    expect(hitTarget([make('kin', 100, { kind: 'familiar' })], [110, 250])?.id).toBe('kin')
    expect(hitTarget([make('kin', 100, { kind: 'familiar' })], [160, 250])).toBeNull()
  })

  it('takes whoever stands in front', () => {
    const pair = [make('behind', 100, { kind: 'familiar', y: 300 }), make('front', 105, { kind: 'familiar', y: 320 })]
    expect(hitTarget(pair, [102, 290])?.id).toBe('front')
  })
})
