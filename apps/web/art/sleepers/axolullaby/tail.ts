import type { V2, V3 } from '../../kit/math.ts'
import { smooth, type Rig } from '../../kit/rig.ts'
import { count, curve, mix } from '../kit.ts'
import * as skins from './skins.ts'

// A paddle as broad as a barn door. The spine goes from the water to the tip
const SPINES: Record<string, { path: V3[]; broad: number }> = {
  peeks: { path: [[0.5, -1.4, 0], [0.42, -0.2, 0], [0.2, 0.7, 0], [-0.1, 1.3, 0]], broad: 0.62 },
  rises: { path: [[1.1, -1.2, 0], [1.45, 0.8, 0], [1.3, 2.5, 0], [0.55, 3.8, 0], [-0.4, 4.2, 0]], broad: 1 },
  leans: { path: [[1.6, -1.2, 0], [1.9, 0.7, 0], [1.4, 2.3, 0], [0.1, 3.0, 0], [-1.3, 2.7, 0]], broad: 1.05 },
  flops: { path: [[2.1, -1.1, 0], [2.2, 0.3, 0.1], [1.4, 1.15, 0.3], [-0.1, 1.15, 0.4], [-1.9, 0.75, 0.4]], broad: 0.86 },
  slips: { path: [[1.9, -1.3, 0], [1.8, -0.2, 0.1], [1.0, 0.45, 0.3], [-0.2, 0.3, 0.4], [-1.5, -0.1, 0.4]], broad: 0.7 },
}
const breadth = (t: number) => Math.sin(Math.min(1, t * 1.08) ** 0.8 * Math.PI) ** 0.7

export function tail(k: Rig, pose: string) {
  const { path, broad } = SPINES[pose]!
  const spine = curve(path, 5)
  const steps = spine.length - 1
  const sides = [1, -1].map((side) => spine.map(([x, y], i): V2 => {
    const [a, b] = [spine[Math.max(0, i - 1)]!, spine[Math.min(steps, i + 1)]!]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(dx, dy) || 1
    const wide = (0.3 + breadth(i / steps) * 1.15 * (side > 0 ? 1 : 0.86)) * broad
    return [x - (dy / long) * wide * side, y + (dx / long) * wide * side]
  }))
  const [tx, ty] = spine.at(-1)!
  const [px, py] = spine.at(-3)!
  const outline = [...sides[0]!, [tx + (tx - px) * 0.7, ty + (ty - py) * 0.7] as V2, ...sides[1]!.reverse()]
  k.plate(smooth(outline, 2), 0.16, skins.fin, { round: 0.08 })
  k.soft(0.2, () => count(steps).forEach((i) => k.limb(spine[i]!, spine[i + 1]!, mix(0.78, 0.14, (i / steps) ** 0.8) * broad, mix(0.78, 0.14, ((i + 1) / steps) ** 0.8) * broad, skins.plain)))
}
export const TAILS = Object.keys(SPINES)
