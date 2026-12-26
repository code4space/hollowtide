import { describe, expect, it, vi } from 'vitest'
import type { Ctx } from '../../../stage/canvas'
import { Prints } from './Prints'

vi.mock('../../../stage/glow', () => ({ drawGlow: vi.fn() }))

// The brightest step that is painted
function lightOf(prints: Prints): number {
  const seen: number[] = [0]
  prints.draw({ globalAlpha: 1, fillStyle: '', fillRect() { seen.push(this.globalAlpha) } } as Pick<Ctx, 'globalAlpha' | 'fillStyle' | 'fillRect'> as Ctx, 0, 0)
  return Math.max(...seen)
}

describe('a trail in the grass', () => {
  it('fades by itself while somebody arrives', () => {
    const prints = new Prints()
    prints.run([0, 0], [90, 0])
    prints.step(0.4)
    expect(lightOf(prints)).toBeGreaterThan(0.8)
    prints.step(3)
    expect(lightOf(prints)).toBe(0)
  })
  it('stays lit behind whoever left, and fades slowly once it is let go', () => {
    const prints = new Prints()
    prints.run([0, 0], [90, 0], true)
    prints.step(30)
    expect(lightOf(prints)).toBeGreaterThan(0.4)
    prints.release()
    prints.step(0.4)
    expect(lightOf(prints)).toBeGreaterThan(0.2)
    prints.step(1.4)
    expect(lightOf(prints)).toBe(0)
  })
})
