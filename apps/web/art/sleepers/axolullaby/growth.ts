import type { V2, V3 } from '../../kit/math.ts'
import { smooth, type Rig } from '../../kit/rig.ts'
import { count, curve } from '../kit.ts'
import * as skins from './skins.ts'

const LEAF: V2[] = smooth([[0.16, 0.02], [0.96, 0.34], [0.8, 0.78], [0.3, 1.0], [-0.34, 0.96], [-0.84, 0.62], [-1.0, 0], [-0.84, -0.6], [-0.34, -0.95], [0.3, -0.98], [0.82, -0.72], [0.98, -0.28]], 2)
const UNDER = LEAF.map(([x, y]): V2 => [x * 1.03, y * 1.03])
// Round leaf with a slit, lies flat
export function lilyPad(k: Rig, at: V3, size: number, lean: V3 = [0, 0, 0], spin = 0) {
  k.at({ pos: at, rot: lean, scale: size }, () => k.at({ rot: [0, spin, 0] }, () => {
    k.plate(LEAF, 0.05, skins.pad, { rot: [-90, 0, 0], round: 0.03 })
    k.plate(UNDER, 0.03, skins.padUnder, { pos: [0, -0.05, 0], rot: [-90, 0, 0], round: 0.02 })
  }))
}

const RINGS = [[0, 8, 58, 1], [1, 7, 34, 0.86], [2, 5, 14, 0.66]] as const
export function lily(k: Rig, at: V3, size: number, rot: V3 = [0, 0, 0], open = 1) {
  k.at({ pos: at, rot, scale: size }, () => {
    for (const [ring, petals, lean, long] of RINGS) count(petals).forEach((i) => k.at({ rot: [0, (i / petals) * 360 + ring * 22, 0] }, () => k.at({ rot: [lean * open + 6, 0, 0] }, () => {
      k.ball([0, long * 0.52, 0], [0.24, long * 0.52, 0.085], ring === 0 ? skins.petalDeep : skins.petal)
    })))
    k.ball([0, 0.2, 0], [0.2, 0.18, 0.2], skins.pollen)
  })
}

export const tendril = (k: Rig, path: V3[]) => k.tube(curve(path, 4), 0.07, 0.04, skins.stem)
