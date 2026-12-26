import type { V2 } from '../../kit/math.ts'
import { paint, type Rig } from '../../kit/rig.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { count, mix, TAU } from '../kit.ts'
import { hot } from './glass.ts'

const [edge, warm, white] = [hot('#ff6a2c'), hot('#ffc04a'), hot('#fffbe6')]
const slabs = ['#3f3158', '#483862', '#362a4e', '#514066'].map((color) => paint(color, { gloss: 0.1, grain: 0.12, light: '#ffc79a', shade: '#1a1038' }))
const tooth = paint('#a8879c', { light: '#ffe6c8', shade: '#5a2a48', gloss: 0.35 })
const SLABS = 7
const [WIDE, DEEP] = [1.12, 1.3]
// Broken along the seam, straight where it lies on the ground
const shard = (i: number): V2[] => {
  const [a, b, c] = [0, 1, 2].map((n) => DEEP * (0.86 + noise(i * 2.3 + n * 5, 3, 8) * 0.34)) as [number, number, number]
  return [[-WIDE * 0.44, 0], [WIDE * 0.42, 0.04], [WIDE * 0.53, b], [WIDE * 0.08, c], [-WIDE * 0.52, a]]
}

// The floor of the lagoon as one finds it. Then something underneath sits up
export function seam(k: Rig, open: number) {
  const glow = paint('#ffb040', { glow: true, contrast: 0.3 }, ([x, y]) => {
    const off = Math.hypot(x, y * 0.7) + (noise(x * 9 + 9, y * 5 + 9, 5) - 0.5) * 0.22
    return off < 0.62 ? white : off < 0.84 ? warm : edge
  })
  k.ball([0, 0.1 + open * 0.3, -0.15], [3.5, 0.2 + open * 0.75, 0.62], glow)
  for (const i of count(SLABS)) {
    const x = (i - (SLABS - 1) / 2) * WIDE
    const middle = Math.max(0, 1 - (x / 3.7) ** 2)
    const uneven = noise(i * 3.7, 4, 6)
    // The upper lip rises, the lower one stays where the floor is
    k.at({ pos: [x, 0.16 + (0.05 + open * 0.98) * middle, 0.12 * middle], rot: [mix(-76, -40, open * middle) + uneven * 8, 0, (uneven - 0.5) * 8 - x * open * 5] }, () => k.plate(shard(i + 9), 0.2, slabs[(i * 3) % slabs.length]!, { round: 0.03 }))
    k.at({ pos: [x, -0.12, 0.62 + DEEP * middle], rot: [-82 + uneven * 5, 0, 0] }, () => k.plate(shard(i + 31), 0.16, slabs[(i * 3 + 2) % slabs.length]!, { round: 0.03 }))
  }
  if (open < 0.5) return
  // Whoever still thinks of an earthquake now sees the teeth
  k.both(() => {
    k.box([0.5, 0.9, 0.62], [0.46, 0.36, 0.1], 0.1, tooth, [6, 0, -4])
    k.box([1.36, 0.92, 0.5], [0.36, 0.24, 0.1], 0.1, tooth, [6, 0, -9])
    k.box([0.86, 0.24, 0.8], [0.34, 0.26, 0.1], 0.09, tooth, [-8, 0, 4])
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
