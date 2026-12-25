import { apply, clamp, mix, move, multiply, rotate, scale, turn, type M34, type V3 } from './math.ts'
import type { Creature, Gait, Manner, Pose, Prim, Rig } from './rig.ts'

// Poses every body can take, worked out from where its parts are
const GROUND = 0.09
const KNEE = 0.45
const STRIDE = { reach: 0.5, most: 0.16 }
const STEP_UP = { reach: 0.3, most: 0.08 }
const NOD = { sleep: 13, eat: 21, sad: 15, joy: -9 }

// Only for sculptures that do not say it themselves
const table = (manner: Manner, ids: string) => ids.split(' ').map((id) => [id, manner] as const)
const MANNERS: Record<string, Manner> = Object.fromEntries([
  ...table({ gait: 'drift' }, 'anglurk auroray bellowhale dewmote dolemoth filabee gustray halcyora kitelet lullamoth lurelet medusong mopewing regalamp requimoth stormanta'),
  ...table({ gait: 'drift' }, 'nudibaron nudibrat nudibrute thalassar tollgrim vanegloria'),
  ...table({ gait: 'hop' }, 'brambloom brinehelm brinepup cairnlet cinderkid erminkle hopfuse jackafuse kettlewren murkmother prismite quarrat shortfuse sporrow stoatiletto thimbloom tonicat yaklet'),
  // Stiff robe
  ...table({ nod: 0.3 }, 'rimeregent'),
  // Bow in their own way
  ...table({ nod: 0 }, 'threadle loominous trumpetal elephanfare parasquall krakenopy glasshush'),
])
export const mannerOf = ({ id, gait, life }: Creature): Required<Manner> => ({ gait: 'step', stride: 1, nod: 1, ...MANNERS[id], ...(gait && { gait }), ...life })

const startOf = ({ matrix }: Prim): V3 => [matrix[3]!, matrix[7]!, matrix[11]!]
const endOf = ({ shape, matrix }: Prim): V3 => apply(matrix, shape.kind === 'limb' ? [0, shape.length, 0] : [0, 0, 0])
const middleOf = (prim: Prim): V3 => {
  const [a, b] = [startOf(prim), endOf(prim)]
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
}
const gap = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

const det = (m: M34) => m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[1]! * (m[4]! * m[10]! - m[6]! * m[8]!) + m[2]! * (m[4]! * m[9]! - m[5]! * m[8]!)
const sizeOf = ({ matrix }: Prim) => Math.cbrt(Math.abs(det(matrix)))
function thickness(prim: Prim) {
  const { shape } = prim
  return sizeOf(prim) * (shape.kind === 'limb' ? shape.ra : shape.kind === 'ball' ? Math.max(...shape.r) : 0)
}

function rangeOf(prim: Prim): [low: number, high: number] {
  const { shape, matrix } = prim
  const heights = (points: V3[]) => points.map((p) => apply(matrix, p)[1])
  if (shape.kind === 'limb') {
    const ends = heights([[0, 0, 0], [0, shape.length, 0]])
    return [Math.min(...ends) - shape.ra * sizeOf(prim), Math.max(...ends) + shape.ra * sizeOf(prim)]
  }
  if (shape.kind === 'plate') {
    const all = heights(shape.points.map(([x, y]): V3 => [x, y, 0]))
    return [Math.min(...all), Math.max(...all)]
  }
  const half = shape.kind === 'ball' ? Math.hypot(matrix[4]! * shape.r[0], matrix[5]! * shape.r[1], matrix[6]! * shape.r[2])
    : shape.kind === 'box' ? Math.abs(matrix[4]!) * shape.half[0] + Math.abs(matrix[5]!) * shape.half[1] + Math.abs(matrix[6]!) * shape.half[2]
      : shape.radius * sizeOf(prim)
  return [matrix[7]! - half, matrix[7]! + half]
}

interface Leg { parts: Set<number>; side: number; hip: number; depth: number; row: number }
export interface Build {
  legs: Iterable<Leg>
  height: number
  // Only older sculptures still say these
  middle?: number
  fourLegged?: boolean
}

// Which parts carry it. Taken from the still body
export function studyLegs({ prims }: Rig): Build {
  const ranges = prims.map(rangeOf)
  const height = Math.max(...ranges.map(([, high]) => high))
  const aside = height * 0.045
  const feet = prims.flatMap((prim, i) => {
    const [low, high] = ranges[i]!
    // Puddles stay where they are
    return prim.shape.kind !== 'ring' && low < height * GROUND && high < height * 0.56 && Math.abs(middleOf(prim)[0]) > aside ? [i] : []
  })
  const legs = [-1, 1].flatMap((side) => {
    const own = feet.filter((i) => Math.sign(middleOf(prims[i]!)[0]) === side).sort((a, b) => middleOf(prims[a]!)[2] - middleOf(prims[b]!)[2])
    return own.reduce<number[][]>((groups, i) => {
      const last = groups.at(-1)
      const near = last?.some((j) => gap(endOf(prims[j]!), endOf(prims[i]!)) < height * 0.12 || gap(startOf(prims[j]!), startOf(prims[i]!)) < height * 0.1)
      if (near) last!.push(i)
      else groups.push([i])
      return groups
    }, []).map((group, row) => legOf(prims, ranges, group, side, row, height))
  })
  return { legs, height }
}

// Shins and knees go where the foot goes
function legOf(prims: readonly Prim[], ranges: readonly [number, number][], feet: number[], side: number, row: number, height: number): Leg {
  const parts = new Set(feet)
  for (let grown = true; grown;) {
    grown = false
    prims.forEach((prim, i) => {
      if (parts.has(i) || (prim.shape.kind !== 'limb' && prim.shape.kind !== 'ball')) return
      const ends = [startOf(prim), endOf(prim)]
      const low = ends.sort((a, b) => a[1] - b[1])[0]!
      if (low[1] > height * 0.36 || ranges[i]![1] > height * 0.62) return
      // Toes may point inwards
      const reach = ranges[i]![0] < height * GROUND ? Math.max(...ends.map(([x]) => x * side)) : low[0] * side
      if (reach < height * 0.03) return
      const touching = ranges[i]![0] < height * GROUND ? ends : [low]
      const touches = [...parts].some((j) => [startOf(prims[j]!), endOf(prims[j]!)].some((end) => Math.min(...touching.map((own) => gap(end, own))) < (thickness(prims[j]!) + thickness(prim)) * 0.8))
      if (!touches) return
      parts.add(i)
      grown = true
    })
  }
  const hip = clamp(Math.max(...[...parts].map((i) => ranges[i]![1])), height * 0.12, height * KNEE)
  const depth = [...parts].reduce((sum, i) => sum + middleOf(prims[i]!)[2], 0) / parts.size
  return { parts, side, hip, depth, row }
}

// A change of space, so parts that touch go on touching
interface Bend { to: (p: V3) => V3; tilt: (p: V3) => number }

function bendPrim(prim: Prim, { to, tilt }: Bend) {
  const start = startOf(prim)
  const [from, end] = [to(start), prim.shape.kind === 'limb' ? to(endOf(prim)) : null]
  const matrix = multiply(rotate([tilt(start), 0, 0]), [...prim.matrix])
  for (const [row, value] of from.entries()) matrix[row * 4 + 3] = value
  if (end && prim.shape.kind === 'limb' && prim.shape.length > 1e-4) for (const row of [0, 1, 2]) matrix[row * 4 + 1] = (end[row]! - from[row]!) / prim.shape.length
  prim.matrix = matrix
}

function takeStep(rig: Rig, pose: Pose, { legs, height }: Build, { gait, stride }: Required<Manner>) {
  if (gait === 'drift') return
  for (const { parts, side, hip, row } of legs) {
    const late = gait === 'hop' ? row % 2 : (row + (side > 0 ? 1 : 0)) % 2
    const phase = (pose.t + late / 2) * Math.PI * 2
    const forward = Math.cos(phase) * Math.min(hip * STRIDE.reach, height * STRIDE.most) * pose.walk * stride
    const up = Math.max(0, -Math.sin(phase)) * Math.min(hip * STEP_UP.reach, height * STEP_UP.most) * pose.walk
    const share = (y: number) => clamp(1 - y / hip)
    const bend: Bend = { to: ([x, y, z]) => [x, y + up * share(y), z + forward * share(y)], tilt: () => 0 }
    for (const i of parts) if (rig.prims[i]) bendPrim(rig.prims[i], bend)
  }
}

const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x) }

const about = (pivot: V3, degrees: number, p: V3) => apply(multiply(multiply(move(pivot), rotate([degrees, 0, 0])), move(scale(pivot, -1))), p)

function nod(rig: Rig, { head: { at, r } }: Creature, degrees: number) {
  if (!degrees) return
  const neck: V3 = [at[0], at[1] - r * 0.85, at[2] - r * 0.35]
  // Whole in the head, gone where the body begins
  const tilt = ([x, y, z]: V3) => {
    const [aside, down, behind] = [Math.abs(x - at[0]) / r, (at[1] - y) / r, (at[2] - z) / r]
    return degrees * (1 - ease((down - 0.6) / 0.6)) * (1 - ease((behind - 0.75) / 0.85)) * (1 - ease((aside - 1.5) / 1.5))
  }
  const bend: Bend = { to: (p) => about(neck, tilt(p), p), tilt }
  const hat: Bend = { to: (p) => about(neck, degrees, p), tilt: () => degrees }
  const by = ({ worn }: { worn: boolean }) => (worn ? hat : bend)
  for (const prim of rig.prims) bendPrim(prim, by(prim))
  for (const eye of rig.eyes) {
    const lean = rotate([by(eye).tilt(eye.at), 0, 0])
    Object.assign(eye, { right: turn(lean, eye.right), up: turn(lean, eye.up), at: by(eye).to(eye.at) })
  }
  for (const mark of rig.marks) {
    const lean = rotate([by(mark).tilt(mark.points[0]!), 0, 0])
    Object.assign(mark, { normal: turn(lean, mark.normal), points: mark.points.map(by(mark).to) })
  }
}

export function enliven(rig: Rig, creature: Creature, pose: Pose, build: Build) {
  const manner = mannerOf(creature)
  if (pose.walk) takeStep(rig, pose, build, manner)
  nod(rig, creature, (pose.sleep * NOD.sleep + pose.eat * NOD.eat + pose.sad * NOD.sad + pose.joy * NOD.joy) * manner.nod)
}

export interface Posture { lean: number; squash: number; roll: number; lift: number }
const upright = (pose: Pose): Posture => ({
  lean: pose.eat * 7 + pose.sad * 4 - pose.joy * 4,
  squash: pose.joy * 0.06 - pose.sleep * 0.15 - pose.rest * 0.09 - pose.eat * 0.05 - pose.sad * 0.05,
  roll: pose.sleep * 3,
  lift: 0,
})

// Whole body, on top of the lean and squash of a fight
export function posture(pose: Pose, gait: Gait = 'step'): Posture {
  const still = upright(pose)
  if (!pose.walk) return still
  const turnOf = (times: number) => Math.sin(pose.t * Math.PI * 2 * times) * pose.walk
  if (gait === 'drift') return { ...still, lean: still.lean + pose.walk * 7, roll: still.roll + turnOf(1) * 3 }
  if (gait === 'hop') return { ...still, lean: still.lean + mix(3, 6, 0.5 - turnOf(1) / 2) * pose.walk, squash: still.squash - turnOf(1) * 0.045 }
  const stride = turnOf(2)
  return { lean: still.lean + pose.walk * 5, squash: still.squash + stride * 0.02, roll: still.roll + turnOf(1) * 2.5, lift: Math.max(0, stride) * 0.03 }
}
