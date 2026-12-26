import { rotate, multiply, move, scale, sub, add, unit, cross, dot, type M34, type V3 } from '../kit/math.ts'
import type { Material, Rig } from '../kit/rig.ts'

// What every great beast is sculpted with
export const TAU = Math.PI * 2
export const count = (n: number) => Array.from({ length: n }, (_, i) => i)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

// Open curve through every point
export const curve = (points: V3[], steps = 3): V3[] => points.slice(0, -1).flatMap((_, i) => count(steps).map((s): V3 => {
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const t = s / steps
  const along = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
  return [along(0), along(1), along(2)]
})).concat([points.at(-1)!])

// Pulls a spot towards each active goal
export const toward = (home: V3, ...goals: [strength: number, goal: V3][]): V3 =>
  goals.reduce<V3>((spot, [strength, goal]) => [0, 1, 2].map((k) => spot[k]! + (goal[k]! - home[k]!) * strength) as V3, home)
export const along = (home: V3[], ...goals: [strength: number, path: V3[]][]): V3[] =>
  home.map((point, i) => toward(point, ...goals.map(([strength, path]): [number, V3] => [strength, path[i]!])))

// Rolls up at the end, in the plane of its last step and `up`
export function curl(points: V3[], up: V3, { turns = 1, radius = 0.4, steps = 9, shrink = 0.72 } = {}): V3[] {
  const [before, end] = [points.at(-2)!, points.at(-1)!]
  const ahead = unit(sub(end, before))
  const side = unit(sub(up, scale(ahead, dot(up, ahead))))
  const out = [...points]
  let spot = end
  let angle = 0
  for (const i of count(steps)) {
    const size = radius * (1 - (i / steps) * shrink)
    const turn = (turns * TAU) / steps
    angle += turn
    spot = add(spot, scale(add(scale(ahead, Math.cos(angle - turn / 2)), scale(side, Math.sin(angle - turn / 2))), size * turn))
    out.push(spot)
  }
  return out
}

interface ArmLook { skin: Material; sucker: Material; from: number; to: number; belly: V3; first?: number; last?: number; every?: number; big?: number; melt?: number; part?: (spot: V3) => boolean }
// One soft limb with a row of suckers on its belly
export function arm(k: Rig, path: V3[], { skin, sucker, from, to, belly, first = 0.15, last = 0.96, every = 2, big = 0.42, melt = 0.12, part = () => true }: ArmLook) {
  const steps = path.length - 1
  const thick = (t: number) => mix(from, to, t ** 0.85)
  k.soft(melt, () => count(steps).filter((i) => part(lerp(path[i]!, path[i + 1]!, 0.5))).forEach((i) => k.limb(path[i]!, path[i + 1]!, thick(i / steps), thick((i + 1) / steps), skin)))
  for (let i = 1; i < steps; i += i / steps > 0.6 ? every + 1 : every) {
    const t = i / steps
    if (t < first || t > last || !part(path[i]!)) continue
    const ahead = unit(sub(path[i + 1]!, path[i - 1]!))
    const down = unit(sub(belly, scale(ahead, dot(belly, ahead))))
    const aside = cross(ahead, down)
    const r = thick(t)
    for (const side of [-1, 1]) {
      const out = unit(add(down, scale(aside, side * 0.62)))
      k.ball(add(path[i]!, scale(out, r * 0.86)), r * big, sucker)
    }
  }
}

export const about = (pivot: V3, rot: V3): M34 => multiply(multiply(move(pivot), rotate(rot)), move(scale(pivot, -1)))
// Turns everything inside around a point
export const tilted = (k: Rig, [x, y, z]: V3, rot: V3, build: () => void) => k.at({ pos: [x, y, z], rot }, () => k.at({ pos: [-x, -y, -z] }, build))
