import { expect, it } from 'vitest'
import { viewFor } from './view'

it('draws in whole steps on every size', () => {
  expect(viewFor(375, 812)).toEqual({ scale: 2, width: 188, height: 406, tall: true })
  expect(viewFor(768, 1024)).toMatchObject({ scale: 3, tall: true })
  expect(viewFor(1440, 900)).toEqual({ scale: 3, width: 480, height: 300, tall: false })
  expect(viewFor(2560, 1300).scale).toBe(4)
})

it('lands on whole pixels of the glass', () => {
  for (const density of [1, 1.25, 1.5, 2, 2.625, 3]) {
    const { scale } = viewFor(412, 915, density)
    expect(scale * density).toBeCloseTo(Math.round(scale * density))
  }
})
