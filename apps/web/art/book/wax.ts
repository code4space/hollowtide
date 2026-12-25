import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { pick } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { cloth, EMBLEMS, type Chapter } from './inks.ts'
import { faded, put } from '../ui/kit.ts'

const SIZE = 32
type Half = 'whole' | 'left' | 'right'

// Where it breaks
const crack = (y: number) => SIZE / 2 + (noise(y / 2.4, 4, 3) - 0.5) * 9

export function seal(name: Chapter | 'secret', half: Half = 'whole'): Canvas {
  const wax = cloth(name)
  const layer = new Layer(SIZE, SIZE + 2)
  const [cx, cy] = [SIZE / 2 - 0.5, SIZE / 2 - 0.5]
  const mine = (x: number, y: number) => half === 'whole' || (half === 'left' ? x < crack(y) : x >= crack(y))
  const depth = (x: number, y: number) => {
    const angle = Math.atan2(y - cy, x - cx)
    return 14.4 + (noise(Math.cos(angle) * 2.2 + 4, Math.sin(angle) * 2.2 + 4, name.length + 2) - 0.5) * 3.4 - Math.hypot(x - cx, y - cy)
  }
  const inside = (x: number, y: number) => mine(x, y) && depth(x, y) > 0
  for (let y = 0; y < SIZE + 2; y++) for (let x = 0; x < SIZE; x++) {
    if (!inside(x, y)) {
      if (inside(x, y - 2)) put(layer, x, y, faded(hex('#2a1a20'), 0.36))
      continue
    }
    const deep = depth(x, y)
    const [nx, ny] = [(x - cx) / 15, (y - cy) / 15]
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) layer.dot(x, y, wax[0]!)
    else if (deep < 3.4) layer.dot(x, y, pick(wax, 0.62 - (nx + ny) * 0.42))
    else if (deep < 4.6) layer.dot(x, y, pick(wax, 0.4 + (nx + ny) * 0.4))
    else layer.dot(x, y, pick(wax, 0.56 - (nx + ny) * 0.08))
  }
  EMBLEMS[name].forEach((row, dy) => [...row].forEach((letter, dx) => {
    const [x, y] = [12 + dx - 1, 12 + dy]
    if (letter !== '#' || !inside(x, y)) return
    layer.dot(x, y, wax[1]!)
    if (EMBLEMS[name][dy + 1]?.[dx] !== '#' && inside(x, y + 1)) layer.dot(x, y + 1, wax[5]!)
  }))
  return layer
}
