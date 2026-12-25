import { describe, expect, it } from 'vitest'
import { viewFor } from '../../../stage/view'
import { seatsFor, sizeOf, spotOf } from './layout'

const SCREENS: [string, number, number, ReturnType<typeof sizeOf>][] = [
  ['small phone', 320, 568, 'tall'], ['phone', 390, 844, 'tall'], ['phone on its side', 844, 390, 'low'], ['tablet', 768, 1024, 'tall'], ['small laptop', 1024, 600, 'low'],
  ['laptop', 1366, 768, 'wide'], ['desktop', 1440, 900, 'wide'], ['wide screen', 2560, 1080, 'wide'], ['very large', 3840, 2160, 'wide'],
]

describe.each(SCREENS)('on a %s', (_, width, height, size) => {
  const view = viewFor(width, height)

  it('has the right composition', () => expect(sizeOf(view)).toBe(size))

  it('stands the guest in the middle, above the belt', () => {
    const [x, y] = spotOf(view)
    expect(Math.abs(x - width / 2)).toBeLessThan(width * 0.02)
    expect(y).toBeGreaterThan(height * 0.4)
    expect(height - y).toBeGreaterThan(size === 'low' ? 90 : 170)
  })

  it('keeps every seat of a party inside the view', () => {
    for (const [x] of seatsFor(view).slice(0, 5)) expect(Math.abs(x)).toBeLessThanOrEqual(view.width / 2 - 30)
  })
})
