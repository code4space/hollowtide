import { expect, it } from 'vitest'
import { eyePixels } from './eyes'

const WIDTH = 40
const HEIGHT = 20

function picture(dark: readonly (readonly [number, number])[]) {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(220)
  for (const [left, top] of dark) for (let y = top; y < top + 5; y++) for (let x = left; x < left + 5; x++) data.fill(10, (y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3)
  return { data, width: WIDTH }
}

it('finds the pair that a blink hides', () => {
  const open = picture([[8, 6], [22, 6]])
  const found = eyePixels(open, open, picture([]))
  expect(found.has(8 * WIDTH + 10)).toBe(true)
  expect(found.has(8 * WIDTH + 24)).toBe(true)
  expect(found.has(15 * WIDTH + 17)).toBe(false)
})

it('ignores what only breathes', () => {
  const found = eyePixels(picture([[8, 6], [22, 6], [15, 13]]), picture([[8, 6], [22, 6]]), picture([]))
  expect(found.has(15 * WIDTH + 17)).toBe(false)
})
