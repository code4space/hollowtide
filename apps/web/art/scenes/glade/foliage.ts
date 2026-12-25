import { random } from '../kit/chance.ts'
import { pick, type Ramp } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import type { Ball } from '../kit/nature.ts'

const LEAF_SHAPES = [
  [[0, 0], [1, 0], [2, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]],
  [[2, 0], [1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
] as const

interface Look {
  // Where the light comes from, in ball space
  sun?: readonly [number, number]
  density?: number
  lift?: number
  rough?: number
}

// Leaf clumps with the light on one side only
export function foliage(layer: Layer, balls: readonly Ball[], ramp: Ramp, seed: string, { sun = [-0.55, 0.6], density = 0.13, lift = 0, rough = 0.16 }: Look = {}) {
  const next = random(seed)
  for (const { x, y, r, flat = 1 } of balls) layer.ellipse(x, y, r * 0.95, r * 0.95 * flat, ramp[0]!)
  const marks = balls.flatMap(({ x, y, r, flat = 1 }) => {
    const luck = (next() - 0.5) * 0.14
    return Array.from({ length: Math.ceil(r * r * Math.PI * density) }, () => {
      const [angle, reach] = [next() * Math.PI * 2, Math.sqrt(next()) * 1.03]
      const [nx, ny] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      const face = nx * sun[0] + ny * sun[1]
      // Clumps stay dark in the middle, bright on the rim
      return { x: x + nx * r, y: y + ny * r * flat, tone: 0.18 + Math.max(0, face) ** 1.6 * 0.72 + luck + lift + (next() - 0.5) * rough, shape: LEAF_SHAPES[Math.floor(next() * LEAF_SHAPES.length)]! }
    })
  })
  marks.sort((a, b) => a.tone - b.tone)
  for (const { x, y, tone, shape } of marks) for (const [dx, dy] of shape) layer.dot(Math.round(x) + dx, Math.round(y) + dy, pick(ramp, tone))
}
