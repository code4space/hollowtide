import { describe, expect, it } from 'vitest'
import { groundOf, viewLimits } from '../ground'
import type { Point } from '../land'
import { Camera, lensFor } from './camera'

const SIZES = [[320, 568], [375, 812], [812, 375], [768, 1024], [1440, 900], [1920, 1080], [2560, 1300]] as const
const LIMITS = viewLimits(groundOf(['shore', 'grove', 'cave', 'jetty']))

describe.each(SIZES)('on %i by %i', (width, height) => {
  const make = () => {
    const camera = new Camera()
    camera.frame(lensFor(width, height))
    return camera
  }

  it('fills the screen with whole pixels', () => {
    const { scale, width: wide, height: tall } = lensFor(width, height)
    expect(Number.isInteger(scale)).toBe(true)
    expect(wide * scale).toBeGreaterThanOrEqual(width)
    expect(tall * scale).toBeGreaterThanOrEqual(height)
  })

  it('never shows what lies beyond the ends', () => {
    const camera = make()
    for (const x of [46, 300, 1500, 2900, 3046]) for (let i = 0; i < 120; i++) {
      camera.follow([x, 380], 1, LIMITS, 1 / 60)
      expect(camera.left).toBeGreaterThanOrEqual(LIMITS[0])
      expect(camera.left + camera.lens.width).toBeLessThanOrEqual(LIMITS[1])
    }
  })

  it('looks ahead of the walker', () => {
    const [still, moving] = [make(), make()]
    for (let i = 0; i < 300; i++) {
      still.follow([1500, 380], 0, LIMITS, 1 / 60)
      moving.follow([1500, 380], 1, LIMITS, 1 / 60)
    }
    expect(moving.left).toBeGreaterThan(still.left)
  })
})

it.each([60, 120, 144])('does not shake at %i Hz', (rate) => {
  const camera = new Camera()
  camera.frame(lensFor(1440, 900))
  let last: number | null = null
  for (let i = 0; i < rate * 6; i++) {
    const at: Point = [1000 + (i * 122) / rate, 380]
    camera.follow(at, 1, LIMITS, 1 / rate)
    const across = Math.round(at[0]) - camera.left
    // Settled, the walker keeps its place on the screen
    if (i > rate * 4 && last !== null) expect(Math.abs(across - last)).toBeLessThanOrEqual(1)
    last = across
  }
})

it('finds the way from the screen to the world and back', () => {
  const camera = new Camera()
  camera.frame(lensFor(1440, 900))
  camera.follow([1500, 380], 0, LIMITS, 1)
  const [x, y] = camera.toWorld(...camera.toScreen(1500, 380))
  expect([Math.round(x), Math.round(y)]).toEqual([1500, 380])
})
