import { describe, expect, it } from 'vitest'
import { cssOf, sceneView, STILL, viewOn } from './camera'

const size = { width: 1200, height: 500 }

describe('the camera', () => {
  it.each([[0, 0], [1200, 500], [600, 250], [90, 430]])('never shows what is beyond an edge when it looks at %i, %i', (x, y) => {
    const view = viewOn({ x, y }, 1.4, size)
    expect(view.x).toBeLessThanOrEqual(0)
    expect(view.y).toBeLessThanOrEqual(0)
    expect(view.x + size.width * 1.4).toBeGreaterThanOrEqual(size.width)
    expect(view.y + size.height * 1.4).toBeGreaterThanOrEqual(size.height)
  })

  it('brings what it looks at towards the middle', () => {
    const { x } = viewOn({ x: 650, y: 250 }, 1.4, size)
    expect(x + 650 * 1.4).toBeCloseTo(600, 0)
  })

  it('moves the far picture less than the near one, without a gap', () => {
    const screen = { width: 1200, height: 800 }
    for (const x of [0, 400, 1200]) {
      const far = sceneView(viewOn({ x, y: 300 }, 1.45, size), 60, screen)
      expect(far.zoom).toBeGreaterThan(1)
      expect(far.zoom).toBeLessThan(1.45)
      expect(far.x).toBeLessThanOrEqual(0)
      expect(far.x + screen.width * far.zoom).toBeGreaterThanOrEqual(screen.width)
    }
  })

  it('rests without a transform', () => {
    expect(cssOf(STILL)).toBe('none')
    expect(sceneView(STILL, 60, size)).toEqual(STILL)
  })
})
