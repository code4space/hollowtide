import { blend, hex, ramp, type RGB } from './color.ts'
import { add, apply, IDENTITY, move, multiply, rotate, scale, stretch, sub, turn, unit, type M34, type V2, type V3 } from './math.ts'

export interface Material { color: string; look: Look; tones: RGB[]; gloss: number; glow: boolean; grain: number; mark?: (u: V3) => Material | null }
export interface Look { gloss?: number; glow?: boolean; grain?: number; shade?: string; light?: string; contrast?: number }

// A coloured surface. Mark paints patterns from local coordinates
export const paint = (color: string, look: Look = {}, mark?: Material['mark']): Material => ({
  color, look, tones: ramp(color, look), gloss: look.gloss ?? 0, glow: look.glow ?? false, grain: look.grain ?? 0, mark,
})
// Trades some colours for others, patterns included
export type Swap = Record<string, string>
function dyed(material: Material, swap: Swap): Material {
  const { color, look, mark } = material
  const paired = mark && ((u: V3) => { const found = mark(u); return found && dyed(found, swap) })
  return !swap[color] && !paired ? material : paint(swap[color] ?? color, look, paired)
}

export const tint = (a: string, b: string, t: number) => blend(a, b, t)

type Shape =
  | { kind: 'ball'; r: V3 }
  | { kind: 'limb'; length: number; ra: number; rb: number }
  | { kind: 'box'; half: V3; round: number }
  | { kind: 'ring'; radius: number; tube: number }
  | { kind: 'plate'; points: V2[]; half: number; round: number }
export interface Prim { shape: Shape; matrix: M34; material: Material; group: number; blend: number; worn: boolean }

export type EyeStyle = 'round' | 'bold' | 'angry' | 'calm' | 'sleepy' | 'sly' | 'dot' | 'glow' | 'hollow'
export interface Eye { at: V3; right: V3; up: V3; iris: RGB; white: RGB; dark: RGB; style: EyeStyle; look: V2; worn: boolean }
export interface Mark { points: V3[]; color: RGB; width: number; normal: V3; worn: boolean }

// Every number is 0 when the creature stands still
export interface Pose {
  view: 'front' | 'back'
  // Turns 0 to 1 over one idle loop
  t: number
  breath: number
  wind: number
  strike: number
  cast: number
  hurt: number
  blink: boolean
  // Only in the life sheet. The kit moves the whole body for each,
  // so a sculpture adds what is its own
  walk: number
  sleep: number
  eat: number
  joy: number
  sad: number
  rest: number
  // One move that nobody else has, half way and at its height
  special: number
}
export const STILL: Pose = { view: 'front', t: 0, breath: 0, wind: 0, strike: 0, cast: 0, hurt: 0, blink: false, walk: 0, sleep: 0, eat: 0, joy: 0, sad: 0, rest: 0, special: 0 }
export const wave = (pose: Pose, amount: number, delay = 0) => Math.sin((pose.t - delay) * Math.PI * 2) * amount

const axisFrame = (from: V3, to: V3): M34 => {
  const y = unit(sub(to, from))
  const helper: V3 = Math.abs(y[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]
  const x = unit([helper[1] * y[2] - helper[2] * y[1], helper[2] * y[0] - helper[0] * y[2], helper[0] * y[1] - helper[1] * y[0]])
  const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  return [x[0], y[0], z[0], from[0], x[1], y[1], z[1], from[1], x[2], y[2], z[2], from[2]]
}

interface Worn { swap?: Swap; worn?: (rig: Rig) => void }

export class Rig {
  readonly prims: Prim[] = []
  readonly eyes: Eye[] = []
  readonly marks: Mark[] = []
  private matrix: M34 = IDENTITY
  private groups = 0
  private group = 0
  private softness = 0
  private wearing = false
  // Where the head is, once the sculpture has said so
  head: M34 | null = null

  private readonly outfit: Worn

  constructor(outfit: Worn = {}) {
    this.outfit = outfit
  }

  // For parts that belong to the Soulbound look only
  get skin() {
    return this.outfit.swap !== undefined
  }

  // Call it once, inside the head: its centre and radius. Accessories are
  // sculpted around a head of radius 1
  wear(center: V3, radius: number | V3, rot: V3 = [0, 0, 0]) {
    this.at({ pos: center, rot, scale: radius }, () => {
      this.head = this.matrix
      if (!this.outfit.worn) return
      this.wearing = true
      this.outfit.worn(this)
      this.wearing = false
    })
  }

  private put(shape: Shape, local: M34, material: Material) {
    const { swap } = this.outfit
    this.prims.push({
      shape, matrix: multiply(this.matrix, local), material: swap && !this.wearing ? dyed(material, swap) : material,
      group: this.group || -this.prims.length - 1, blend: this.softness, worn: this.wearing,
    })
  }

  // Everything inside is moved, rotated in degrees, then scaled
  at(place: { pos?: V3; rot?: V3; scale?: number | V3 }, build: () => void) {
    const before = this.matrix
    const size = place.scale ?? 1
    this.matrix = multiply(multiply(multiply(before, move(place.pos ?? [0, 0, 0])), rotate(place.rot ?? [0, 0, 0])), stretch(typeof size === 'number' ? [size, size, size] : size))
    build()
    this.matrix = before
  }
  // Melts everything inside into one skin
  soft(radius: number, build: () => void) {
    const before = [this.group, this.softness] as const
    this.group = ++this.groups
    this.softness = radius
    build()
    ;[this.group, this.softness] = before
  }
  // Builds twice, the second time mirrored left to right
  both(build: (side: 1 | -1) => void) {
    build(1)
    const before = this.matrix
    this.matrix = multiply(before, stretch([-1, 1, 1]))
    build(-1)
    this.matrix = before
  }

  ball(center: V3, radius: number | V3, material: Material, rot: V3 = [0, 0, 0]) {
    this.put({ kind: 'ball', r: typeof radius === 'number' ? [radius, radius, radius] : radius }, multiply(move(center), rotate(rot)), material)
  }
  limb(from: V3, to: V3, startRadius: number, endRadius: number, material: Material) {
    this.put({ kind: 'limb', length: Math.hypot(...sub(to, from)), ra: startRadius, rb: endRadius }, axisFrame(from, to), material)
  }
  // A chain of limbs through every point
  tube(points: V3[], startRadius: number, endRadius: number, material: Material) {
    const steps = points.length - 1
    const at = (i: number) => startRadius + ((endRadius - startRadius) * i) / steps
    for (let i = 0; i < steps; i++) this.limb(points[i]!, points[i + 1]!, at(i), at(i + 1), material)
  }
  box(center: V3, half: V3, round: number, material: Material, rot: V3 = [0, 0, 0]) {
    this.put({ kind: 'box', half, round }, multiply(move(center), rotate(rot)), material)
  }
  // Lies flat in the local XZ plane
  ring(center: V3, radius: number, tube: number, material: Material, rot: V3 = [0, 0, 0]) {
    this.put({ kind: 'ring', radius, tube }, multiply(move(center), rotate(rot)), material)
  }
  // A flat outline in the local XY plane, for fins, wings, leaves and ears
  plate(points: V2[], thickness: number, material: Material, place: { pos?: V3; rot?: V3; round?: number } = {}) {
    this.put({ kind: 'plate', points, half: thickness / 2, round: place.round ?? 0.02 }, multiply(move(place.pos ?? [0, 0, 0]), rotate(place.rot ?? [0, 0, 0])), material)
  }
  cone(base: V3, tip: V3, radius: number, material: Material) {
    this.limb(base, tip, radius, radius * 0.08, material)
  }

  // Facing is the direction the eye looks out of the head
  eye(at: V3, facing: V3, size: number | V2, { iris = '#2b2140', white = '#fff8e8', dark = '#1b1330', style = 'round' as EyeStyle, look = [0, 0] as V2, tilt = 0 } = {}) {
    const [w, h] = typeof size === 'number' ? [size, size * 1.2] : size
    const out = unit(facing)
    const side = unit([out[2], 0, -out[0]])
    const up: V3 = [out[1] * side[2] - out[2] * side[1], out[2] * side[0] - out[0] * side[2], out[0] * side[1] - out[1] * side[0]]
    const [c, s] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
    const right = add(scale(side, c), scale(up, s))
    const top = add(scale(up, c), scale(side, -s))
    const flipped = this.matrix[0]! * (this.matrix[5]! * this.matrix[10]! - this.matrix[6]! * this.matrix[9]!) < 0
    this.eyes.push({
      at: apply(this.matrix, at), right: turn(this.matrix, scale(right, flipped ? -w : w)), up: turn(this.matrix, scale(top, h)),
      iris: hex(iris), white: hex(white), dark: hex(dark), style, look: [flipped ? look[0] : look[0], look[1]], worn: this.wearing,
    })
  }
  // A drawn line on the surface, for mouths, scars and seams
  line(points: V3[], color: string, facing: V3 = [0, 0, 1], width = 1) {
    this.marks.push({ points: points.map((p) => apply(this.matrix, p)), color: hex(color), width, normal: unit(turn(this.matrix, facing)), worn: this.wearing })
  }
}

// Alternate legs, both together, or none at all
export type Gait = 'step' | 'hop' | 'drift'
// Only what the kit should do differently for it
export interface Manner {
  gait?: Gait
  // Times the usual length of a step, and bow of the head
  stride?: number
  nod?: number
}

export interface Creature {
  id: string
  // How much of the frame it fills, 0.55 tiny to 1 huge
  size: number
  // Centre and half height of the head, for icons
  head: { at: V3; r: number }
  // How it gets about, stepping if nothing is said
  gait?: Gait
  life?: Manner
  build: (rig: Rig, pose: Pose) => void
}

// Rounds a coarse outline into a curve
export function smooth(points: V2[], steps = 4): V2[] {
  const at = (i: number) => points[(i + points.length) % points.length]!
  return points.flatMap((_, i) => Array.from({ length: steps }, (_, s): V2 => {
    const t = s / steps
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const along = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
    return [along(0), along(1)]
  }))
}
