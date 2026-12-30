import { expect, it } from 'vitest'
import { wayTo } from './wayTo'

const gifts = [2, 5, 9].map((at, i) => ({ rank: (i + 1) as 1 | 2 | 3, name: '', text: '', at, reached: false }))
it.each([[0, 2, 0], [1, 2, 0.5], [2, 5, 0], [4, 5, 2 / 3], [30, null, 1]])('with %s echoes on the way to %s', (earned, next, way) => {
  expect(wayTo({ earned, next, gifts })).toBeCloseTo(way)
})
