import { describe, expect, it } from 'vitest'
import { coverScale } from './coverScale'
import { placeTip } from './placeTip'

const VIEW = { width: 375, height: 800 }
const TIP = { width: 200, height: 60 }

describe('placeTip', () => {
  it('sits centred above its anchor', () => {
    expect(placeTip({ left: 150, top: 400, width: 60, height: 40 }, TIP, VIEW)).toEqual({ left: 80, top: 330, side: 'above', point: 100 })
  })

  it('goes below at the top edge', () => {
    expect(placeTip({ left: 150, top: 20, width: 60, height: 40 }, TIP, VIEW)).toMatchObject({ top: 70, side: 'below' })
  })

  it('stays inside the view and still points at the anchor', () => {
    const { left, point } = placeTip({ left: 330, top: 400, width: 40, height: 40 }, TIP, VIEW)
    expect([left, left + point]).toEqual([167, 350])
  })
})

it.each([
  [1440, 900, 1, 4],
  [1280, 720, 1, 3],
  [1920, 1080, 1, 4],
  [375, 812, 2, 3],
  [390, 844, 3, 10 / 3],
])('covers %i by %i at whole device pixels', (width, height, ratio, scale) => {
  expect(coverScale({ width: 480, height: 270 }, { width, height }, ratio)).toBe(scale)
})
