import { hex } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { bayer } from '../scenes/kit/color.ts'
import { random } from '../scenes/kit/chance.ts'
import { DEEP, faded, frame, put, sprite, tile, type Paint } from '../ui/kit.ts'

const SHADE = hex('#150f2c')
// Contact shadow, loose at the rim
export const shadow = (width: number) => () => {
  const height = Math.round(width * 0.24)
  return tile(width, height, (x, y) => {
    const [dx, dy] = [(x - width / 2 + 0.5) / (width / 2), (y - height / 2 + 0.5) / (height / 2)]
    const reach = Math.hypot(dx, dy)
    if (reach > 1) return null
    if (reach < 0.66) return faded(SHADE, 0.58)
    return (1 - reach) / 0.34 > bayer(x, y) ? faded(SHADE, 0.46) : null
  })
}

const CRACK = 56
const CRACK_FRAMES = 4
// One column a step
export function crack(): Canvas {
  const canvas = new Canvas(CRACK * CRACK_FRAMES, CRACK)
  const chance = random('crack')
  const arms = Array.from({ length: 7 }, (_, arm) => {
    let [x, y, angle] = [CRACK / 2, CRACK / 2, (arm / 7) * Math.PI * 2 + chance() * 0.6]
    return Array.from({ length: 26 }, () => {
      angle += (chance() - 0.5) * 1.1
      x += Math.cos(angle)
      y += Math.sin(angle)
      return [Math.round(x), Math.round(y)] as const
    })
  })
  for (let step = 0; step < CRACK_FRAMES; step++) {
    const [from, to] = step < 2 ? [0, (step + 1) * 13] : [(step - 1) * 9, 26]
    const plot = (grow: number, paint: Parameters<typeof put>[3]) => {
      for (const arm of arms) for (const [x, y] of arm.slice(from, to)) for (let dy = -grow; dy <= grow; dy++) for (let dx = -grow; dx <= grow; dx++) {
        if (x + dx >= 0 && x + dx < CRACK) put(canvas, step * CRACK + x + dx, y + dy, paint)
      }
    }
    plot(1, DEEP)
    plot(0, hex('#ffffff'))
  }
  return canvas
}

const RING = [84, 24] as const
// Chalk circle, open on both sides
export const groundRing = (light: Paint, dark: Paint) => () => tile(...RING, (x, y) => {
  const [w, h] = RING
  const [dx, dy] = [x - w / 2 + 0.5, y - h / 2 + 0.5]
  const reach = Math.hypot(dx / (w / 2), dy / (h / 2))
  const angle = Math.abs(Math.atan2(dy / h, dx / w))
  const open = angle < 0.24 || angle > Math.PI - 0.24
  if (reach > 1 || reach < 0.78 || open) return null
  return reach > 0.94 ? faded(DEEP, 0.55) : dy < 0 ? light : dark
})

// Barrier pane. Slice 14
export const shell = () => frame({ width: 44, height: 44, cuts: [11, 11, 11, 11], shadow: 0 }, ({ depth, side, left, top, x, y }) => {
  const white = hex('#ffffff')
  if (depth === 0) return faded(hex('#e8f8ff'), 0.95)
  if (depth === 1) return faded(hex('#6fc3f5'), 0.9)
  if (depth === 2 && side !== 'bottom') return faded(white, 0.35)
  if (left + top > 15 && left + top < 19 && left < 14) return faded(white, 0.75)
  if (left + top === 21 && left < 14) return faded(white, 0.55)
  return depth < 6 && (x + y) % 2 ? faded(hex('#a5dcff'), 0.4) : faded(hex('#a5dcff'), 0.12)
})

// Behind a critical number: long and short points by turns
const POP = [56, 36] as const
export const critical = () => tile(...POP, (x, y) => {
  const [dx, dy] = [(x - POP[0] / 2 + 0.5) / (POP[0] / 2), (y - POP[1] / 2 + 0.5) / (POP[1] / 2)]
  const turn = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * 14) % 1
  const long = Math.floor((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * 14) % 2
  const reach = Math.hypot(dx, dy) / (0.62 + (1 - Math.abs(turn * 2 - 1)) * (long ? 0.36 : 0.18))
  if (reach > 1) return null
  if (reach > 0.88) return DEEP
  if (reach > 0.76) return hex('#ffd35c')
  return dy < -0.12 ? hex('#d9472f') : hex('#a82a24')
})

// Points at whoever is up
export const pointer = () => sprite(['ooooooooo', 'ohhhhhhho', 'obbbbbbbo', ' obbbbdo ', '  obbdo  ', '   odo   ', '    o    '], { o: DEEP, h: hex('#fff0b8'), b: hex('#f0ae3c'), d: hex('#ad701f') })
