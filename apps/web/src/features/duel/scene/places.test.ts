import { describe, expect, it } from 'vitest'
import { viewFor } from '../../../stage/view'
import { placesFor, STANDS } from './places'

const SIZES = [[375, 812], [768, 1024], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300]] as const

describe('the ring on every window', () => {
  it.each(SIZES)('keeps both corners in the picture at %i x %i', (width, height) => {
    const view = viewFor(width, height)
    const { team, rival, bell, edge, horizon, back } = placesFor(view)
    for (const { x, size } of [team, rival]) {
      expect(x - STANDS[size] / 2).toBeGreaterThanOrEqual(0)
      expect(x + STANDS[size] / 2).toBeLessThanOrEqual(view.width)
    }
    expect(bell.y - 104).toBeGreaterThan(0)
    expect(horizon).toBeLessThan(back)
    // Room below for the main button
    expect(edge / view.height).toBeLessThan(0.76)
  })
})
