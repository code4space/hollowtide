import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread } from '../scenes/kit/color.ts'
import { moonDial } from '../scenes/kit/landmarks.ts'
import { curve, Layer } from '../scenes/kit/layer.ts'
import { shadow } from '../scenes/kit/nature.ts'
import { BRASS, SEPIA } from './inks.ts'

const [WIDTH, HEIGHT] = [480, 270]
const WOOD = spread(12, '#0e0a1e', '#22142a', '#3d2230', '#5c3436', '#83503f', '#b0744e', '#dda168')
const DARK = hex('#0b0818')
const PLANK = 34

// A chart table at night, seen from above
export function table(): Canvas {
  const layer = new Layer(WIDTH, HEIGHT)
  const lampAt = (x: number, y: number) => Math.max(0, 1 - Math.hypot((x - 62) / 330, (y - 18) / 230)) * 0.52 + Math.max(0, 1 - Math.hypot((x - 420) / 200, (y - 30) / 190)) * 0.2
  layer.fill(0, 0, WIDTH - 1, HEIGHT - 1, (x, y) => {
    const board = Math.floor(y / PLANK)
    const joint = (x + board * 173) % 260
    if (y % PLANK === 0 || joint < 1) return mix(WOOD[0]!, WOOD[2]!, lampAt(x, y))
    const grain = noise(x / 46, y / 1.7 + board * 9, 7) * 0.5 + noise(x / 15, y / 2.6, 3 + board) * 0.3
    const knot = Math.hypot((x - ((board * 137) % 470)) / 9, (y - board * PLANK - 17) / 5)
    const tone = 0.13 + lampAt(x, y) + (grain - 0.4) * 0.26 + (y % PLANK === 1 ? 0.08 : 0) - (knot < 1 ? 0.12 : knot < 1.3 ? 0.05 : 0)
    return dither(WOOD, tone, x, y, 0.5)
  })
  chart(layer)
  lamp(layer, 56, 30)
  inkwell(layer, 424, 34)
  mug(layer, 30, 226)
  shadow(layer, 446, 236, 26, 24, DARK, 0.5)
  moonDial(layer, 443, 230, 22, BRASS, hex('#1a2258'), hex('#ffe9a4'))
  shells(layer)
  return layer
}

function chart(layer: Layer) {
  layer.poly([[328, 266], [352, 214], [408, 238], [392, 280], [330, 280]], DARK)
  layer.poly([[324, 262], [350, 210], [406, 234], [388, 280], [322, 280]], (x, y) => {
    const route = Math.abs(noise(x / 16, y / 16, 5) - 0.5) < 0.03
    return route ? SEPIA[1]! : mix(hex('#b8925e'), hex('#e0c088'), noise(x / 12, y / 12, 2) > 0.5 ? 0.3 : 0.6)
  })
  layer.line([[324, 262], [350, 210], [406, 234]], hex('#f4dfab'))
}

function lamp(layer: Layer, x: number, y: number) {
  layer.fill(x - 90, y - 60, x + 90, y + 70, (px, py) => {
    const near = 1 - Math.hypot(px - x, (py - y) * 1.1) / 88
    return near > 0 ? mix(layer.color(px, py), hex('#ffb347'), Math.floor(near * 5 + bayer(px, py) * 0.9) / 5 * 0.5) : undefined
  })
  shadow(layer, x + 5, y + 6, 25, 24, DARK, 0.5)
  layer.ellipse(x, y, 22, 22, BRASS[0]!)
  layer.ellipse(x, y, 20.6, 20.6, (px, py) => pick(BRASS, 0.52 - (px - x + py - y) / 66 + (Math.hypot(px - x, py - y) > 17 ? 0.16 : 0)))
  layer.ellipse(x, y, 14, 14, BRASS[0]!)
  layer.ellipse(x, y, 13, 13, (px, py) => pick(spread(5, '#ff9a3c', '#ffc760', '#fff0b0', '#fffdf0'), 1 - Math.hypot(px - x, py - y) / 15))
  for (const turn of [0, 1, 2]) {
    const [c, s] = [Math.cos((turn / 3) * Math.PI), Math.sin((turn / 3) * Math.PI)]
    layer.line([[x - c * 14, y - s * 14], [x + c * 14, y + s * 14]], BRASS[1]!)
  }
  layer.ellipse(x, y, 4, 4, BRASS[2]!)
  layer.ellipse(x - 1, y - 1, 2, 2, BRASS[6]!)
}

function inkwell(layer: Layer, x: number, y: number) {
  shadow(layer, x + 4, y + 5, 17, 15, DARK, 0.5)
  layer.ellipse(x, y, 15, 14, hex('#161232'))
  layer.ellipse(x, y, 13.6, 12.6, (px, py) => pick(spread(6, '#241f4c', '#3b3570', '#6a63a4', '#a9a2d8'), 0.6 - (px - x + py - y) / 40))
  layer.ellipse(x, y, 7, 6.4, hex('#0b0818'))
  layer.ellipse(x - 2, y - 2, 2, 1.2, hex('#8b84c8'))
  // A gull feather, resting in it
  const quill = curve([[x + 1, y + 1], [x - 26, y + 16], [x - 62, y + 22]], 12)
  layer.line(quill.map(([px, py]) => [px + 3, py + 5] as const), DARK, 3)
  layer.line(quill, hex('#e9dfd0'), (t) => (t < 0.35 ? 1 : 2 + Math.sin((t - 0.35) * 4.6) * 7))
  layer.line(quill, hex('#a797a4'))
}

function mug(layer: Layer, x: number, y: number) {
  shadow(layer, x + 6, y + 6, 22, 21, DARK, 0.5)
  layer.ellipse(x + 20, y + 2, 8, 7, hex('#2c4c5c'))
  layer.ellipse(x + 20, y + 2, 4, 3.4, WOOD[4]!)
  layer.ellipse(x, y, 19, 19, hex('#1c2f42'))
  layer.ellipse(x, y, 17.6, 17.6, (px, py) => pick(spread(6, '#2c5468', '#4c8594', '#8fc4c0', '#d6f0e0'), 0.52 - (px - x + py - y) / 50))
  layer.ellipse(x, y, 13.6, 13.6, hex('#2a1420'))
  layer.ellipse(x, y, 12.6, 12.6, (px, py) => (Math.hypot(px - x + 5, py - y + 5) < 4 ? hex('#c98a52') : mix(hex('#5c2c20'), hex('#8a4a2c'), noise(px / 6, py / 6, 3))))
}

function shells(layer: Layer) {
  for (const [x, y, light, dark] of [[112, 18, '#ffd9c4', '#b8705c'], [366, 14, '#dff0ea', '#6f98a0'], [24, 128, '#ffe9b0', '#a87838'], [460, 136, '#f4c4d4', '#94506c'], [70, 256, '#dff0ea', '#6f98a0']] as const) {
    shadow(layer, x + 2, y + 3, 6, 5, DARK, 0.5)
    layer.ellipse(x, y, 6, 5, hex(dark))
    layer.ellipse(x, y - 0.4, 5, 4, (px) => ((Math.round(px) - x) % 2 ? hex(light) : mix(hex(light), hex(dark), 0.4)))
  }
}
