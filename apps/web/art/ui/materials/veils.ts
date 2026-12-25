import type { Canvas } from '../../kit/png.ts'
import { bayer } from '../../scenes/kit/color.ts'
import { DEEP, faded, tile } from '../kit.ts'

const LEVELS = 6
// Dark at the start, gone at the end, dithered only between levels
const fall = (length: number, darkest: number) => (along: number, x: number, y: number) => {
  const at = (1 - along / length) ** 1.3 * LEVELS
  const level = Math.floor(at) + (at % 1 > bayer(x, y) ? 1 : 0)
  return level > 0 ? faded(DEEP, (level / LEVELS) * darkest) : null
}

export function veil(side: 'top' | 'bottom' | 'left' | 'right', length: number, darkest: number): Canvas {
  const shade = fall(length, darkest)
  const upright = side === 'top' || side === 'bottom'
  return tile(upright ? 4 : length, upright ? length : 4, (x, y) => {
    const along = { top: y, bottom: length - 1 - y, left: x, right: length - 1 - x }[side]
    return shade(along, x, y)
  })
}

export const scrim = () => tile(4, 4, (x, y) => faded(DEEP, (x + y) % 2 ? 0.82 : 0.68))
