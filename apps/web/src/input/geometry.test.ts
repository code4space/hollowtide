import { describe, expect, it } from 'vitest'
import { closest, nearest, type Box } from './geometry'

const box = (left: number, top: number, width = 100, height = 40): Box => ({ left, top, right: left + width, bottom: top + height })

describe('nearest', () => {
  const grid = [box(0, 0), box(110, 0), box(220, 0), box(0, 50), box(110, 50), box(220, 50)]
  const from = (index: number, direction: 'up' | 'down' | 'left' | 'right') => nearest(grid[index]!, grid, direction)

  it('walks a grid cell by cell', () => {
    expect([from(0, 'right'), from(1, 'right'), from(4, 'up'), from(1, 'down'), from(5, 'left')]).toEqual([1, 2, 1, 4, 4])
  })

  it('stops at the edge', () => {
    expect([from(0, 'up'), from(0, 'left'), from(5, 'right'), from(5, 'down')]).toEqual([-1, -1, -1, -1])
  })

  it('prefers the element straight ahead over a closer one aside', () => {
    expect(nearest(box(0, 0), [box(130, 60), box(300, 5)], 'right')).toBe(1)
    expect(nearest(box(0, 0), [box(160, 44), box(0, 140)], 'down')).toBe(1)
  })

  it('still reaches something aside when nothing lies ahead', () => {
    expect(nearest(box(0, 0), [box(400, 300)], 'down')).toBe(0)
  })

  it('picks the best centred of two rows below', () => {
    expect(nearest(box(100, 0, 200), [box(0, 60, 150), box(160, 60, 90)], 'down')).toBe(1)
  })

  it('moves between a card and the button inside it', () => {
    const [card, button, below] = [box(0, 0, 300, 200), box(100, 150), box(0, 220, 300)]
    expect(nearest(card, [button, below], 'down')).toBe(0)
    expect(nearest(button, [card, below], 'down')).toBe(1)
  })

  it('tells overlapping figures on a stage apart', () => {
    expect(nearest(box(0, 0, 80, 80), [box(50, 20, 80, 80)], 'right')).toBe(0)
    expect(nearest(box(0, 0, 80, 80), [box(50, 20, 80, 80)], 'down')).toBe(-1)
  })
})

it('finds the closest box around a lost place', () => {
  expect(closest(box(0, 100), [box(0, 0), box(0, 150), box(500, 100)])).toBe(1)
  expect(closest(box(0, 0), [])).toBe(-1)
})
