import { clamp, mix, type V2, type V3 } from '../../kit/math.ts'
import { paint, wave, type Material, type Pose, type Rig } from '../../kit/rig.ts'

export const TAU = Math.PI * 2
export const count = (n: number) => Array.from({ length: n }, (_, i) => i)
export const share = (x: number) => x - Math.floor(x)
// Same scatter every time, so nothing jumps
export const scatter = (a: number, b: number) => share(Math.sin(a * 127.1 + b * 311.7) * 43758.5453)

export const disc = (radius: number, corners = 22): V2[] => count(corners).map((i) => [Math.cos((i / corners) * TAU) * radius, Math.sin((i / corners) * TAU) * radius])
export const starShape = (points: number, waist: number, size = 1): V2[] => count(points * 2).map((i) => {
  const reach = (i % 2 ? waist : 1) * size
  return [Math.sin((i / points) * Math.PI) * reach, Math.cos((i / points) * Math.PI) * reach]
})

// Upright, flat at both ends. Its marks see the height as z
export const drum = (k: Rig, from: number, to: number, radius: number, look: Material, corners?: number) =>
  k.plate(disc(radius, corners), Math.max(0.01, to - from - 0.03), look, { pos: [0, (from + to) / 2, 0], rot: [-90, 0, 0], round: 0.015 })

// Turned on a lathe, from pairs of height and radius
export const turned = (k: Rig, profile: V2[], look: Material | ((height: number) => Material), step = 0.08) => k.soft(0.05, () => {
  profile.slice(1).forEach(([top, end], i) => {
    const [from, start] = profile[i]!
    const rows = Math.max(1, Math.round((top - from) / step))
    for (const row of count(rows + 1)) {
      const [height, r] = [mix(from, top, row / rows), mix(start, end, row / rows)]
      k.ball([0, height, 0], [r, 0.06, r], typeof look === 'function' ? look(height) : look)
    }
  })
})

export const arc = (a: V3, b: V3, c: V3, d: V3, steps = 6): V3[] => count(steps + 1).map((i) => {
  const t = i / steps
  const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
  return [0, 1, 2].map((axis) => a[axis]! * weights[0]! + b[axis]! * weights[1]! + c[axis]! * weights[2]! + d[axis]! * weights[3]!) as V3
})
export const sagging = (a: V3, b: V3, drop: number, steps = 5): V3[] => count(steps + 1).map((i) => {
  const t = i / steps
  return [mix(a[0], b[0], t), mix(a[1], b[1], t) - drop * 4 * t * (1 - t), mix(a[2], b[2], t)]
})

// Both views look at it flat
export const TO_VIEWER = 34
const TWINKLE = starShape(4, 0.26)
export const twinkle = (k: Rig, pos: V3, size: number, light: Material, turn = 0) => k.at({ pos, rot: [0, TO_VIEWER, turn], scale: size }, () => {
  k.plate(TWINKLE, 0.14, light, { round: 0.05 })
  k.ball([0, 0, 0], 0.32, light)
})

// How far a mark is from a drawn stroke, and how far along it
export function besides(x: number, y: number, a: V2, b: V2) {
  const [ex, ey] = [b[0] - a[0], b[1] - a[1]]
  const t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))
  return [Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t), t] as const
}

// A note one can see
export const note = (k: Rig, at: V3, size: number, turn: number, look: Material) => k.at({ pos: at, rot: [0, TO_VIEWER, turn], scale: size }, () => {
  k.ball([0, 0, 0], [0.3, 0.23, 0.14], look, [0, 0, 20])
  k.limb([0.25, 0.05, 0], [0.25, 0.95, 0], 0.07, 0.07, look)
  k.tube([[0.25, 0.95, 0], [0.5, 0.72, 0], [0.56, 0.46, 0]], 0.1, 0.05, look)
})

interface Plume { look: Material; size: number; tall: number; delay?: number; drift?: number; puffs?: number }
// Puffs that rise, swell and are gone
export function plume(k: Rig, p: Pose, [x, y, z]: V3, { look, size, tall, delay = 0, drift = 0, puffs = 4 }: Plume) {
  if (size <= 0) return
  k.soft(size * 0.16, () => {
    for (const i of count(puffs)) {
      const way = share(p.t + i / puffs + delay)
      const swell = size * (0.36 + way * 0.86) * Math.min(1, (1 - way) * 4.5)
      const at: V3 = [x + Math.sin(way * 5 + delay * 9) * size * 0.5 + drift * way, y + way * tall, z - way * size * 0.5]
      k.ball(at, swell, look)
      for (const lobe of count(3)) {
        const angle = TAU / 4 + lobe * (TAU / 3) + Math.sin(i * 2.4 + delay * 5) * 0.5
        k.ball([at[0] + Math.cos(angle) * swell * 0.86, at[1] + Math.sin(angle) * swell * 0.55, at[2] + Math.sin(angle * 1.7) * swell * 0.5], swell * 0.56, look)
      }
    }
  })
}

// Patches with a star in each, like a chart of the sky. Runs round the z axis
export function charted(coat: Material, patches: Material[], star: Material, columns: number, rows: number, bare = 0.17): Material {
  const seed = (i: number, j: number) => {
    const column = ((i % columns) + columns) % columns
    return [i + 0.5 + (scatter(column, j) - 0.5) * 0.62, j + 0.5 + (scatter(column + 40, j) - 0.5) * 0.62] as const
  }
  return paint(coat.color, coat.look, ([x, y, z]) => {
    const [u, v] = [(Math.atan2(x, y) / TAU + 0.5) * columns, z * rows + 50]
    let [first, second, which] = [Infinity, Infinity, 0]
    for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1]) {
      const [i, j] = [Math.floor(u) + di, Math.floor(v) + dj]
      const [a, b] = seed(i, j)
      const far = Math.hypot(a - u, b - v)
      if (far < first) [first, second, which] = [far, first, ((i % columns) + columns) % columns + j * 2]
      else if (far < second) second = far
    }
    return second - first < bare ? null : first < 0.16 ? star : patches[which % patches.length]!
  })
}

// How much an act has of the body, two acts at once included
export const most = (...amounts: number[]) => Math.min(1, Math.max(...amounts))
export const hum = (p: Pose, amount: number) => wave(p, amount) + Math.sin(p.t * TAU * 3) * amount * 0.4
