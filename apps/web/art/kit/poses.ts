import type { V3 } from './math.ts'
import type { Creature, Pose, Rig } from './rig.ts'

const TAU = Math.PI * 2
export const around = (count: number, build: (angle: number, index: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}
export const spin = (heading: number, reach: V3, center: V3): V3 => {
  const h = (heading / 360) * TAU
  return [center[0] + Math.sin(h) * reach[0], center[1] + reach[1], center[2] + Math.cos(h) * reach[2]]
}

type Goal<T> = [strength: number, goal: T]
// Pulls a spot towards each active goal
export const toward = (home: V3, ...goals: Goal<V3>[]): V3 =>
  goals.reduce<V3>((spot, [strength, goal]) => [0, 1, 2].map((i) => spot[i]! + (goal[i]! - home[i]!) * strength) as V3, home)
export const along = (home: V3[], ...goals: Goal<V3[]>[]): V3[] =>
  home.map((point, i) => toward(point, ...goals.map(([strength, path]): Goal<V3> => [strength, path[i]!])))

const slant = (degrees: number) => Math.sin((degrees / 360) * TAU)
// Exact when nothing tilts
export const bowed = (k: Rig, neck: number, rot: V3, sink: number, build: () => void) =>
  k.at({ pos: [neck * slant(rot[2]), neck * slant(rot[0] / 2) ** 2 * 2 - sink, -neck * slant(rot[0])], rot }, build)
// Half way, then the height
export const beats = (p: Pose) => [p.special === 0.5 ? 1 : 0, p.special === 1 ? 1 : 0] as const
// Swing and lift of one foot
export const stride = (p: Pose, delay: number) => {
  const phase = (p.t + delay) * TAU
  return [Math.cos(phase) * p.walk, Math.max(0, -Math.sin(phase)) * p.walk] as const
}

// Bends down by itself, the kit leaves its head alone
export const ownBow = (self: Creature): Creature => ({ ...self, life: { ...self.life, nod: 0 } })
