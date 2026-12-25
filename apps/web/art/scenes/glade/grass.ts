import { spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { piece } from '../title/sheet.ts'
import { BARK, INK, LIGHT, REED } from './palette.ts'

interface Clump { count: number; tall: number; seed: number; ramp: Ramp; heads?: number; thick?: number; spread?: number }

// Blades from one bed, dark at the foot
function clump(layer: Layer, { count, tall, seed, ramp, heads = 0, thick = 1.6, spread = 16 }: Clump) {
  const [W, H] = [layer.width, layer.height]
  const blades = Array.from({ length: count }, (_, i) => ({ i, high: tall * (0.5 + spot(i, 1, seed) * 0.5) })).sort((a, b) => b.high - a.high)
  for (const { i, high } of blades) {
    const share = (i + 0.5) / count
    const sway = (share - 0.5) * 1.3 + (spot(i, 2, seed) - 0.5) * 0.7
    const x = 6 + share * (W - 13)
    // The bed is round, its edge stands further back
    const base = H - 1 - (2 * share - 1) ** 2 * 5 - spot(i, 7, seed) * 2.4
    const path = curve([[x, base], [x + sway * 2, H - high * 0.55], [x + sway * spread, H - high]], 10)
    const tone = 0.2 + spot(i, 3, seed) * 0.55
    layer.line(path, (_px, py) => pick(ramp, tone - Math.max(0, (py - H + tall * 0.4) / (tall * 0.4)) * 0.3 + ((H - py) / tall) * 0.24), (t) => thick * (1.15 - t * 0.7))
    if (heads && i % heads === 0) {
      const [hx, hy] = path.at(-1)!
      layer.line([[hx, hy], [hx - sway * 2, hy + 7]], pick(BARK, 0.6 + spot(i, 5, seed) * 0.25), 2.6)
      layer.dot(hx, hy - 1.6, BARK[7]!)
    }
  }
}

const tuft = (name: string, width: number, height: number, look: Clump) => piece(name, width, height, [width / 2, height - 1], (layer) => clump(layer, look))

// Reeds in the shade behind, bright grass in the light
const shade = REED.slice(0, 5)
const lit = REED.slice(2).map((color) => mix(color, LIGHT, 0.12))
export const GRASS = [
  tuft('reeds-a', 40, 62, { count: 17, tall: 58, seed: 1, ramp: shade, heads: 5 }),
  tuft('reeds-b', 36, 54, { count: 15, tall: 50, seed: 2, ramp: shade, heads: 6 }),
  tuft('reeds-c', 34, 46, { count: 15, tall: 42, seed: 3, ramp: REED.slice(1, 6), heads: 7 }),
  tuft('grass-a', 34, 32, { count: 19, tall: 29, seed: 4, ramp: REED.slice(1, 7), thick: 1.4, spread: 12 }),
  tuft('grass-b', 30, 27, { count: 17, tall: 24, seed: 5, ramp: lit, thick: 1.4, spread: 11 }),
  tuft('grass-c', 26, 21, { count: 14, tall: 18, seed: 6, ramp: lit, thick: 1.3, spread: 9 }),
  tuft('dark-a', 78, 104, { count: 17, tall: 98, seed: 7, ramp: REED.slice(0, 2).map((color) => mix(color, INK, 0.35)), heads: 4, thick: 2.8, spread: 26 }),
  tuft('dark-b', 64, 66, { count: 17, tall: 60, seed: 8, ramp: REED.slice(0, 3).map((color) => mix(color, INK, 0.3)), thick: 2.6, spread: 24 }),
]
