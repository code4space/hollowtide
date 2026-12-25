import { apply, move, multiply, rotate, turn, type M34, type V3 } from './math.ts'
import { type Creature, type Pose, type Prim, type Rig } from './rig.ts'

// Poses every body can take, worked out from where its parts are
const FOOT = 0.09
const HIP = 0.42
const STRIDE = 0.15
const STEP_UP = 0.08
const NOD = { sleep: 15, eat: 24, sad: 17, joy: -9 }

const centerOf = ({ shape, matrix }: Prim): V3 => apply(matrix, shape.kind === 'limb' ? [0, shape.length / 2, 0] : [0, 0, 0])
function rangeOf({ shape, matrix }: Prim): [low: number, high: number] {
  const size = Math.cbrt(Math.abs(matrix[0]! * (matrix[5]! * matrix[10]! - matrix[6]! * matrix[9]!) - matrix[1]! * (matrix[4]! * matrix[10]! - matrix[6]! * matrix[8]!) + matrix[2]! * (matrix[4]! * matrix[9]! - matrix[5]! * matrix[8]!)))
  const ys = (points: V3[]) => points.map((p) => apply(matrix, p)[1])
  if (shape.kind === 'limb') return [Math.min(...ys([[0, 0, 0], [0, shape.length, 0]])) - shape.ra * size, Math.max(...ys([[0, 0, 0], [0, shape.length, 0]])) + shape.ra * size]
  const half = shape.kind === 'ball' ? Math.hypot(matrix[4]! * shape.r[0], matrix[5]! * shape.r[1], matrix[6]! * shape.r[2])
    : shape.kind === 'box' ? Math.abs(matrix[4]!) * shape.half[0] + Math.abs(matrix[5]!) * shape.half[1] + Math.abs(matrix[6]!) * shape.half[2]
      : shape.kind === 'ring' ? shape.radius * size : 0
  if (shape.kind === 'plate') { const all = ys(shape.points.map(([x, y]): V3 => [x, y, 0])); return [Math.min(...all), Math.max(...all)] }
  return [matrix[7]! - half, matrix[7]! + half]
}

export interface Build { height: number; legs: Set<number>; middle: number; fourLegged: boolean }
// Which parts carry it. Taken from the still body
export function studyLegs(rig: Rig): Build {
  const ranges = rig.prims.map(rangeOf)
  const height = Math.max(...ranges.map(([, high]) => high))
  const legs = new Set(rig.prims.flatMap((prim, i) => {
    const [low, high] = ranges[i]!
    return low < height * FOOT && high < height * 0.56 && Math.abs(centerOf(prim)[0]) > height * 0.045 ? [i] : []
  }))
  const depths = [...legs].map((i) => centerOf(rig.prims[i]!)[2])
  const [back, front] = [Math.min(...depths), Math.max(...depths)]
  return { height, legs, middle: (back + front) / 2, fourLegged: front - back > height * 0.42 }
}

// Moves the ground end of a leg and leaves the hip alone
const swung = (forward: number, up: number, hip: number): M34 => [1, 0, 0, 0, 0, 1 - up / hip, 0, up, 0, -forward / hip, 1, forward]

function takeStep(rig: Rig, pose: Pose, { height, legs, middle, fourLegged }: Build, gait: Creature['gait']) {
  if (!legs.size || gait === 'drift') return
  const hip = height * HIP
  for (const i of legs) {
    const prim = rig.prims[i]
    if (!prim) continue
    const [x, , z] = centerOf(prim)
    const other = gait === 'hop' ? false : x > 0 !== (fourLegged && z > middle)
    const phase = (pose.t + (other ? 0.5 : 0)) * Math.PI * 2
    const forward = Math.cos(phase) * height * STRIDE * pose.walk
    const up = Math.max(0, -Math.sin(phase)) * height * STEP_UP * pose.walk
    prim.matrix = multiply(swung(forward, up, hip), prim.matrix)
  }
}

function nod(rig: Rig, { head }: Creature, degrees: number) {
  if (!degrees) return
  const neck: V3 = [head.at[0], head.at[1] - head.r * 0.85, head.at[2] - head.r * 0.35]
  const bend = multiply(multiply(move(neck), rotate([degrees, 0, 0])), move([-neck[0], -neck[1], -neck[2]]))
  const belongs = ([x, y, z]: V3) => y > neck[1] && Math.hypot(x - head.at[0], y - head.at[1], z - head.at[2]) < head.r * 2.4
  for (const prim of rig.prims) if (prim.worn || belongs(centerOf(prim))) prim.matrix = multiply(bend, prim.matrix)
  for (const eye of rig.eyes) if (eye.worn || belongs(eye.at)) Object.assign(eye, { at: apply(bend, eye.at), right: turn(bend, eye.right), up: turn(bend, eye.up) })
  for (const mark of rig.marks) if (mark.worn || belongs(mark.points[0]!)) Object.assign(mark, { points: mark.points.map((p) => apply(bend, p)), normal: turn(bend, mark.normal) })
}

export function enliven(rig: Rig, creature: Creature, pose: Pose, build: Build) {
  if (pose.walk) takeStep(rig, pose, build, creature.gait)
  nod(rig, creature, pose.sleep * NOD.sleep + pose.eat * NOD.eat + pose.sad * NOD.sad + pose.joy * NOD.joy)
}

// Whole body, on top of the lean and squash of a fight
export function posture(pose: Pose): { lean: number; squash: number; roll: number; lift: number } {
  const stride = Math.sin(pose.t * Math.PI * 4) * pose.walk
  return {
    lean: pose.walk * 5 + pose.eat * 7 + pose.sad * 4 - pose.joy * 4,
    squash: stride * 0.02 - pose.sleep * 0.15 - pose.rest * 0.09 - pose.eat * 0.05 - pose.sad * 0.05 + pose.joy * 0.06,
    roll: Math.sin(pose.t * Math.PI * 2) * pose.walk * 2.5 + pose.sleep * 3,
    lift: Math.max(0, stride) * 0.03,
  }
}
