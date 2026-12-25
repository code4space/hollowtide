import { hex } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { pick, spread } from '../scenes/kit/color.ts'
import type { Layer } from '../scenes/kit/layer.ts'
import { DUSK } from '../scenes/title/palette.ts'
import { piece } from '../scenes/title/sheet.ts'

const METAL = spread(9, '#38162c', '#6b2f34', '#a55a34', '#dd9440', '#ffd070', '#fff3b8')
const LONG = 40

// Half the width at this depth
function half(v: number) {
  if (v < 0 || v > LONG) return -1
  if (v < 5) return 3.4
  if (v < 12) return 6 + Math.sqrt((v - 5) / 7) * 6
  if (v < 31) return 12 + ((v - 12) / 19) ** 1.8 * 4
  return 16 + (v - 31) * 0.52
}

function swung(layer: Layer, turn: number) {
  const [px, py] = [36, 5]
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const ball = [px - Math.sin(turn * 0.45) * (LONG + 4), py + Math.cos(turn * 0.45) * (LONG + 4)] as const
  layer.ellipse(ball[0], ball[1], 4, 4, (x, y) => METAL[x + y < ball[0] + ball[1] ? 5 : 2]!)
  layer.fill(0, 0, 71, 55, (x, y) => {
    const [dx, dy] = [x - px, y - py]
    const [u, v] = [dx * cos + dy * sin, dy * cos - dx * sin]
    const wide = half(v)
    if (Math.abs(u) > wide) return undefined
    const side = u / wide
    const band = (v > 12 && v < 14) || (v > 28 && v < 31) || v > LONG - 2
    const shine = Math.max(0, 1 - Math.abs(side + 0.42) * 4.5) * 0.4
    return pick(METAL, 0.56 - side * 0.34 + shine + (band ? 0.16 : 0) - (v > 31 && v < 33 ? 0.24 : 0) + (noise(u / 4, v / 4, 2) - 0.5) * 0.07)
  })
  layer.outline(DUSK.ink)
}

// From one side to the other, 5 pictures
export const bells = [-0.5, -0.26, 0, 0.26, 0.5].map((turn, i) => piece(`bell-${i}`, 72, 56, [36, 5], (layer: Layer) => swung(layer, turn)))

const bulb = (lit: boolean) => piece(lit ? 'bulb-lit' : 'bulb', 5, 7, [2, 0], (layer: Layer) => {
  layer.rect(1, 0, 3, 2, DUSK.lamp.iron)
  layer.rect(1, 2, 3, 4, hex(lit ? '#ffcf73' : '#4d4378'))
  layer.rect(0, 3, 5, 2, hex(lit ? '#ffcf73' : '#4d4378'))
  layer.dot(2, 3, hex(lit ? '#fffbe0' : '#8f86bd'))
})
export const bulbs = [bulb(true), bulb(false)]
