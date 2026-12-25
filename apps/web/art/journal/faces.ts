import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { renderPortrait } from '../kit/render.ts'
import { PEOPLE } from '../people/cast.ts'
import { mix } from '../scenes/kit/color.ts'
import { tile } from '../ui/kit.ts'

const SIZE = 40
const SKY = hex('#8fd0d8')

// Small prints of everybody who writes
export const faces = (): Record<string, () => Canvas> => Object.fromEntries(PEOPLE.map((person) => [`face-${person.id}`, () => {
  const bust = renderPortrait(person, SIZE)
  return tile(SIZE, SIZE, (x, y) => {
    const [r, g, b, a] = bust.get(x, y)
    return a ? [r, g, b, 255] : mix(SKY, hex('#fffdf5'), Math.floor((y / SIZE) * 6) / 8)
  })
}]))
