import type { V2, V3 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { TAU } from '../kit.ts'
import { copper, speck } from './skins.ts'

const seam = paint('#232647')
const stone = (color: string) => paint(color, { grain: 0.14, light: '#ffe2ae', shade: '#1d1a45' }, ([x, y, z]) => (Math.sin(z * 5.2 + x) * Math.sin(z * 2.1 + 1) > 0.9 || Math.abs(Math.sin(x * 3 + y * 5)) < 0.03 ? seam : null))
const STONES = [stone('#4c4d72'), stone('#565880'), stone('#434467')]
const turf = paint('#6f8a6a', { grain: 0.2, light: '#ffe9b4', shade: '#25305a' })

const HEX: V2[] = Array.from({ length: 6 }, (_, i): V2 => [Math.cos((i / 6) * TAU), Math.sin((i / 6) * TAU)])
// Six sides, standing up
export function column(k: Rig, [x, y, z]: V3, r: number, tall: number, skin: Material) {
  k.plate(HEX.map(([a, b]): V2 => [a * r, b * r]), tall, skin, { pos: [x, y + tall / 2, z], rot: [-90, 0, 0], round: 0.05 })
}

export interface Rock { at: V3; tall: number }
// The tallest of the Stacks, as the sea left it
export function basalt(k: Rig, { at: [x, y, z], tall }: Rock) {
  const spots: [number, number, number][] = [[0, 0, 1], [0.74, 0.1, 0.93], [-0.72, 0.16, 0.96], [0.36, 0.7, 0.84], [-0.4, 0.74, 0.88], [0.38, -0.66, 0.97], [-0.36, -0.62, 0.9], [1.06, 0.8, 0.5], [-1.1, 0.86, 0.42], [1.42, 0.1, 0.34], [-1.4, 0.0, 0.3], [0.02, 1.36, 0.3]]
  spots.forEach(([dx, dz, share], i) => {
    column(k, [x + dx, y, z + dz], 0.45, tall * share, STONES[i % 3]!)
    if (share > 0.8) k.ball([x + dx, y + tall * share + 0.04, z + dz], [0.4, 0.09 + speck(i, 2) * 0.05, 0.4], turf)
  })
  // Somebody once measured the wind up here
  k.limb([x, y + tall, z], [x + 0.06, y + tall + 0.9, z], 0.06, 0.04, copper)
  k.ball([x + 0.06, y + tall + 0.95, z], 0.1, copper)
}
