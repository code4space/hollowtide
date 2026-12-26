import { describe, expect, it, vi } from 'vitest'
import { seenThrough } from '../../../stage/useStage'
import { viewFor } from '../../../stage/view'
import { boothOf, shotOf } from './booth'

const SIZES = [[320, 568], [375, 812], [768, 1024], [812, 375], [1440, 900], [1920, 1080]] as const
// Dots from the feet to the ears of somebody tall
const TALL = 74
const HEADER = 60

describe('where whoever joins is seen', () => {
  it.each(SIZES)('keeps head and feet on a page of %i x %i', (width, height) => {
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', height)
    const view = viewFor(width, height)
    const booth = boothOf(view)
    for (const beside of [0, 1]) {
      const shot = shotOf(booth, beside)
      const feet = seenThrough(shot, view, [booth.x, booth.y])
      const head = seenThrough(shot, view, [booth.x, booth.y - TALL])
      expect(feet.y).toBeLessThanOrEqual(height)
      expect(head.y).toBeGreaterThanOrEqual(beside && height > 500 ? HEADER : -8)
      expect(feet.x).toBeGreaterThan(0)
      expect(feet.x).toBeLessThan(width)
    }
  })

  it.each([[812, 375], [1440, 900]])('makes room for the plate on a wide page of %i x %i', (width, height) => {
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', height)
    const view = viewFor(width, height)
    const booth = boothOf(view)
    const middle = (beside: number) => seenThrough(shotOf(booth, beside), view, [booth.x, booth.y]).x
    expect(middle(0)).toBeCloseTo(width / 2, -1)
    expect(middle(1)).toBeLessThan(width * 0.36)
  })
})
