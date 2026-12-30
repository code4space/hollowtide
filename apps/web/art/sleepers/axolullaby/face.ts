import { apply, clamp, invert, type V3 } from '../../kit/math.ts'
import { swiftDistance } from '../../kit/render.ts'
import { Rig } from '../../kit/rig.ts'
import { count } from '../kit.ts'
import * as skins from './skins.ts'

export interface Mood { open: number; puff: number; gape: number; oh: number; lips: number; wide: boolean; pupils: boolean }

const MELT = 0.55
// Shared with the smile, which has to lie on it
function skull(k: Rig, puff: number) {
  k.soft(MELT, () => {
    k.ball([0, 0.28, -0.15], [2.5 + puff, 1.12 + puff * 0.7, 1.75], skins.skin)
    k.ball([0, -0.28, 0.72], [2.12 + puff * 0.8, 0.86 + puff * 0.5, 1.3], skins.plain)
    k.ball([0, 0.86, -0.5], [1.62 + puff, 0.66, 1.15], skins.skin)
    k.both(() => {
      k.ball([1.62, -0.24, 0.3], [0.98 + puff * 0.6, 0.78 + puff * 0.5, 1.05], skins.plain)
      k.ball([1.52, 0.72, 0.72], [0.52, 0.46, 0.5], skins.plain)
    })
  })
}

// How far to the front its skin reaches at a spot of the face
function reachOf(puff: number) {
  const rig = new Rig()
  skull(rig, puff)
  const parts = rig.prims.map((prim) => ({ prim, inverse: invert(prim.matrix) }))
  const near = (p: V3) => parts.reduce((before, { prim, inverse }) => {
    const d = swiftDistance(prim, apply(inverse, p))
    if (before === Infinity) return d
    const h = Math.max(MELT - Math.abs(before - d), 0) / MELT
    return Math.min(before, d) - h * h * MELT * 0.25
  }, Infinity)
  return (x: number, y: number): V3 => {
    let z = 2.6
    for (let i = 0; i < 80 && z > -1.5; i++) {
      const d = near([x, y, z])
      if (d < 0.01) break
      z -= Math.max(d * 0.8, 0.01)
    }
    return [x, y, z]
  }
}

const SMILE = 2.28
const STEPS = 44
// Wide, and it means nothing by it
function smile(k: Rig, on: (x: number, y: number) => V3) {
  const line = count(STEPS + 1).map((i) => { const along = (i / STEPS) * 2 - 1; return on(along * SMILE, -0.58 + 0.66 * Math.abs(along) ** 2.6) })
  k.tube(line, 0.065, 0.065, skins.seam)
  k.both(() => k.ball(line.at(-1)!, 0.095, skins.seam))
}

function maw(k: Rig, gape: number) {
  k.soft(0.4, () => k.ball([0, -0.62 - gape * 0.72, 0.7], [1.6, 0.5 + gape * 0.5, 1.12], skins.plain))
  k.ball([0, -0.42 - gape * 0.42, 1.36], [0.5 + gape * 1.08, 0.16 + gape * 1.06, 0.62], skins.mawOf(gape))
}

// An O, for a note or for a candle
function round(k: Rig, at: V3, size: number, lips: number) {
  const r = 0.16 + size * 0.34
  if (lips) k.ring(at, r + 0.1, 0.13, skins.plain, [84, 0, 0])
  k.ball(at, [r + 0.07, r * 1.1 + 0.07, 0.14], skins.seam)
  k.ball([at[0], at[1], at[2] + 0.03], [r, r * 1.1, 0.14], skins.throat)
}

// Everything between the gills, around the middle of the head
export function face(k: Rig, { open, puff, gape, oh, lips, wide, pupils }: Mood) {
  const on = reachOf(puff)
  skull(k, puff)
  if (gape > 0.05) maw(k, gape)
  if (oh > 0.05) round(k, on(0, -0.46), oh, lips)
  else if (gape < 0.3) smile(k, on)
  const r = wide ? 0.54 : 0.42
  const surface = skins.eyeOf(clamp(open, 0, 1.1), pupils)
  k.both(() => {
    k.at({ pos: [1.58, 0.78, 1.0], rot: [-6, 24, 0] }, () => k.ball([0, 0, 0], [r, r * 0.94, r * 0.7], surface))
    const [x, y, z] = on(0.36, 0.08)
    k.ball([x, y, z - 0.02], [0.09, 0.06, 0.05], skins.nostril)
  })
}
// Middle of each eye, in the space of the sculpture
export const eyesIn = (k: Rig) => k.prims.filter(({ material }) => skins.eyeSkins.has(material)).map(({ matrix: m, shape }): V3 => {
  const front = shape.kind === 'ball' ? shape.r[2] : 0
  return [m[3]! + m[2]! * front, m[7]! + m[6]! * front, m[11]! + m[10]! * front]
})
