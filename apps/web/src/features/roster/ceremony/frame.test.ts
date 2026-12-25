import { expect, it } from 'vitest'
import { riteFrame } from './frame'

const SCREENS = [[375, 812], [768, 1024], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300], [812, 375]] as const

it.each(SCREENS)('fills %i by %i in whole pixels', (width, height) => {
  const frame = riteFrame(width, height)
  expect(Number.isInteger(frame.scale)).toBe(true)
  expect(frame.width * frame.scale).toBeGreaterThanOrEqual(width)
  expect(frame.height * frame.scale).toBeGreaterThanOrEqual(height)
})

// A sheet frame is 96 rows high
it.each(SCREENS.filter(([width]) => width !== 812))('leaves room above the driftkin on %i by %i', (width, height) => {
  expect(riteFrame(width, height).y).toBeGreaterThanOrEqual(96)
})

it('keeps whole device pixels on sharp screens', () => {
  expect(Number.isInteger(riteFrame(390, 844, 3).scale * 3)).toBe(true)
})
