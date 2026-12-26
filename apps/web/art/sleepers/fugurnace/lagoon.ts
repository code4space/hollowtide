import type { V2 } from '../../kit/math.ts'
import { paint, type Material, type Rig } from '../../kit/rig.ts'
import { facets, noise } from '../../scenes/kit/chance.ts'
import { count, mix, TAU } from '../kit.ts'
import { hot } from './glass.ts'

const [edge, warm, white] = [hot('#ff6a2c'), hot('#ffc04a'), hot('#fffbe6')]
const slabs = ['#43304a', '#4d3750', '#392843', '#564058'].map((color) => paint(color, { gloss: 0.1, grain: 0.12, light: '#ffc79a', shade: '#1a1038' }))
const tooth = paint('#dcc8b6', { light: '#fff6e0', shade: '#5a2a48', gloss: 0.35 })
const cells = facets(0.7, 0.62, 21)

const lineAt = (x: number) => Math.sin(x * 1.7 + 0.6) * 0.13 + (noise(x * 2.3 + 9, 1, 4) - 0.5) * 0.24
// The floor of the lagoon as one finds it: crust, and a seam that is white hot
export function seam(k: Rig, open: number) {
  const [w, tall, d] = [4.5, 0.5 + open * 0.75, 2.7]
  const crust = paint('#43304a', { grain: 0.12 }, ([x, , z]): Material => {
    const [px, pz] = [x * w, z * d]
    const reach = Math.max(0, 1 - (px / 3.1) ** 2)
    const off = Math.abs(pz - 1.1 - lineAt(px)) / (0.085 + open * 0.5) / Math.sqrt(reach || 0.001)
    if (reach && off < 1) return off < 0.6 ? white : warm
    if (reach && off < 1.6 + open) return edge
    const cell = cells(px + 20, pz + 20)
    if (cell.edge < 0.035 + open * 0.06 && Math.hypot(px, pz - 1.1) < 1.2 + open * 3.2) return edge
    return slabs[Math.floor(cell.luck * slabs.length)]!
  })
  k.ball([0, 0, 0], [w, tall, d], crust)
  if (open < 0.5) return
  // Whoever still thinks of an earthquake now sees the teeth
  k.both((side) => {
    const lean = lineAt(side)
    k.box([0.86, tall * 0.98, 0.62 + lean], [0.82, 0.24, 0.16], 0.1, tooth, [44, -8, -5])
    k.box([0.74, tall * 0.72, 1.98 + lean], [0.7, 0.18, 0.14], 0.09, tooth, [-30, 8, -5])
  })
}

// Where it was a moment ago
export function hollow(k: Rig, t: number, molten: boolean) {
  const pool = paint('#ffb040', { glow: true, contrast: 0.4 }, ([x, , z]) => {
    const far = Math.hypot(x, z)
    const ripple = Math.sin(far * 13 - t * TAU) + noise(x * 5 + 9, z * 5 + 9, 3) * 0.8
    return far > 0.92 ? edge : ripple > 0.9 ? white : ripple > -0.2 ? warm : edge
  })
  k.ball([0, 0.02, 0], [2.7, 0.14, 1.5], pool)
  const OUT: V2[] = [[-0.5, 0], [0.5, 0], [0.34, 0.5], [0.02, 0.78], [-0.36, 0.44]]
  if (!molten) for (const i of count(13)) {
    const turn = (i / 13) * TAU
    const size = 0.8 + noise(i * 3.1, 2, 7) * 0.7
    k.at({ pos: [Math.sin(turn) * 2.85, -0.04, Math.cos(turn) * 1.6], rot: [0, (turn * 360) / TAU, 0] }, () =>
      k.plate(OUT.map(([x, y]): V2 => [x * size, y * size]), 0.24, slabs[i % slabs.length]!, { rot: [mix(24, 44, noise(i, 5, 3)), 0, 0], round: 0.03 }))
  }
}
