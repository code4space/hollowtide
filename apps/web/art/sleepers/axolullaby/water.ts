import { hex, type RGB } from '../../kit/color.ts'
import { Canvas } from '../../kit/png.ts'
import { paint, type Rig } from '../../kit/rig.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix } from '../../scenes/kit/color.ts'
import type { Draw, Giant } from '../giant.ts'

// Never seen, only where it cuts the body off
const SURFACE = paint('#00ff00', { glow: true, contrast: 0 })
const isSurface = ([r, g, b]: readonly number[]) => g! > 90 && g! > r! * 1.6 && g! > b! * 1.6
const pond = (k: Rig) => k.box([0, -3, -1], [14, 3, 12], 0.01, SURFACE)

// Outlines are no part of the body
const isInk = ([r, g, b]: readonly number[]) => r! * 0.3 + g! * 0.59 + b! * 0.11 < 46

const DEEP = hex('#0a0d26')
const FOAM = hex('#cfdcff')
// Rows until the second one is gone
const FADES = 33

// Black water holds a second one, upside down
export const onWater = ({ baseline }: Pick<Giant, 'baseline'>) => (draw: Draw): Canvas => {
  const whole = draw()
  const cut = draw((k, build) => { build(); pond(k) })
  const below = draw((k, build) => k.at({ scale: [1, -1, 1] }, build))
  const { width, height } = whole
  const out = new Canvas(width, height)
  const isUnder = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && whole.get(x, y)[3] > 0 && isSurface(cut.get(x, y))
  const isSeen = (x: number, y: number) => y >= 0 && whole.get(x, y)[3] > 0 && !isSurface(cut.get(x, y))
  const isEdge = (x: number, y: number) => isUnder(x, y) && isInk(whole.get(x, y)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isSeen(x + dx!, y + dy!))
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (isSeen(x, y) || isEdge(x, y)) {
      const [r, g, b] = whole.get(x, y)
      out.set(x, y, [r, g, b])
      continue
    }
    if (isUnder(x, y) && isSeen(x, y - 1)) {
      const breaks = noise(x / 6, y / 4, 4)
      out.set(x, y, breaks > 0.4 ? FOAM : DEEP, breaks > 0.4 ? 200 : 255)
      continue
    }
    const far = Math.max(0, y - baseline) / FADES
    if (!isUnder(x, y) && y < baseline - 10) continue
    const shift = Math.round((noise(x / 70, y / 1.4, 7) - 0.5) * (3 + far * 12))
    const [r, g, b, a] = below.get(Math.min(width - 1, Math.max(0, x + shift)), y)
    // Ripples break it up, more and more of them
    if (!a || noise(x / 22, y * 0.8, 3) < far * 0.95 - 0.12) continue
    const seen: RGB = mix([r, g, b], DEEP, 0.4 + far * 0.3)
    out.set(x, y, seen, Math.round(225 * Math.max(0.25, 1 - far * 0.55)))
  }
  return out
}
