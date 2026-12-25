import { describe, expect, it } from 'vitest'
import { frame } from './camera'
import { blendAt, lampsAt, nightAt } from './light'
import { orbAt } from './sky'
import { readWishes } from './useStage'

describe('the light of the hour', () => {
  it('knows the four moods', () => {
    expect([2, 6.5, 13, 19].map((hour) => blendAt(hour).from)).toEqual([0, 1, 2, 3])
  })

  it('never jumps between two minutes', () => {
    for (let minute = 1; minute < 24 * 60; minute++) {
      const [before, now] = [blendAt((minute - 1) / 60), blendAt(minute / 60)]
      if (before.from === now.from && before.to === now.to) expect(Math.abs(now.share - before.share)).toBeLessThan(0.03)
      expect(Math.abs(lampsAt(minute / 60) - lampsAt((minute - 1) / 60))).toBeLessThan(0.03)
    }
  })

  it('burns lamps at night only', () => {
    expect([lampsAt(13), lampsAt(22), nightAt(13), nightAt(23)]).toEqual([0, 1, 0, 1])
    expect([orbAt(13).kind, orbAt(18.5).kind, orbAt(23).kind]).toEqual(['none', 'sun', 'moon'])
  })
})

describe('the camera', () => {
  it.each([[375, 667], [375, 812], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300], [3440, 1440]])('fills %i by %i with whole pixels', (width, height) => {
    const { scale, width: across, height: down, left } = frame(width, height, 140)
    expect(Number.isInteger(scale)).toBe(true)
    expect(across * scale).toBeGreaterThanOrEqual(width)
    expect(down * scale).toBeGreaterThanOrEqual(height)
    expect(left + across).toBeLessThanOrEqual(880)
  })
})

it('listens to wishes only while developing', () => {
  expect(readWishes('?hour=21&tide=1&still=1', true)).toEqual({ hour: 21, tide: true, still: true })
  expect(readWishes('?hour=21&tide=1&still=1', false)).toEqual({ hour: null, tide: null, still: false })
})
