import type { V2 } from '../../kit/math.ts'
import { smooth, type Rig } from '../../kit/rig.ts'
import { copper, copperDark } from './skins.ts'

// What thirty years of kites, roofs and masts have left in its hide. Each stands on the tip of its rod
const flat = (points: V2[], size: number): V2[] => points.map(([x, y]) => [x * size, y * size])
const COCK: V2[] = [[-0.5, 0.28], [-0.36, 0.34], [-0.3, 0.52], [-0.2, 0.64], [-0.14, 0.56], [-0.06, 0.66], [0, 0.52], [0, 0.36], [0.16, 0.24], [0.3, 0.32], [0.36, 0.56], [0.56, 0.7], [0.72, 0.62], [0.66, 0.5], [0.78, 0.4], [0.62, 0.32], [0.6, 0.12], [0.34, -0.06], [0.06, -0.12], [-0.18, -0.04], [-0.32, 0.12], [-0.34, 0.24]]
const FISH: V2[] = [[-0.6, 0], [-0.36, 0.2], [0, 0.28], [0.3, 0.14], [0.6, 0.32], [0.5, 0], [0.6, -0.3], [0.3, -0.12], [0, -0.2], [-0.34, -0.14]]
const SHIP: V2[] = [[-0.5, -0.02], [0.5, 0.02], [0.36, -0.2], [-0.34, -0.2]]

function arrow(k: Rig, size: number) {
  k.limb([-0.8 * size, 0, 0], [0.7 * size, 0, 0], 0.05, 0.05, copper)
  k.plate(flat([[-1.16, 0], [-0.78, 0.2], [-0.78, -0.2]], size), 0.06, copper)
  k.plate(flat([[0.6, 0], [0.96, 0.22], [0.86, 0], [0.96, -0.22]], size), 0.06, copperDark)
}
// The four corners of the world, and none of them is right any more
function corners(k: Rig, size: number, turn: number) {
  k.at({ pos: [0, -0.34 * size, 0], rot: [0, turn, 0] }, () => {
    for (const way of [0, 90]) k.at({ rot: [0, way, 0] }, () => k.limb([-0.42 * size, 0, 0], [0.42 * size, 0, 0], 0.04, 0.04, copperDark))
    for (const way of [0, 90, 180, 270]) k.at({ rot: [0, way, 0] }, () => k.ball([0.46 * size, 0, 0], 0.09 * size, copper))
  })
}
export function cockerel(k: Rig, size: number, turn: number) {
  corners(k, size, turn * 0.2 + 30)
  k.at({ rot: [0, turn, 0] }, () => {
    arrow(k, size)
    k.plate(smooth(flat(COCK, size), 2), 0.09, copper, { pos: [0, 0.16 * size, 0], round: 0.03 })
  })
}
export function fish(k: Rig, size: number, turn: number) {
  k.at({ rot: [0, turn, 0] }, () => k.plate(smooth(flat(FISH, size), 2), 0.09, copper, { pos: [0, 0.12 * size, 0], round: 0.03 }))
}
export function pointer(k: Rig, size: number, turn: number) {
  corners(k, size, turn * 0.3)
  k.at({ rot: [0, turn, 0] }, () => arrow(k, size))
}
export function ship(k: Rig, size: number, turn: number) {
  k.at({ rot: [0, turn, 0] }, () => {
    k.plate(flat(SHIP, size), 0.12, copperDark, { pos: [0, 0.2 * size, 0] })
    k.limb([0, 0.2 * size, 0], [0, 0.92 * size, 0], 0.04, 0.03, copperDark)
    k.plate(flat([[0.04, 0.3], [0.04, 0.86], [0.42, 0.34]], size), 0.05, copper)
    k.plate(flat([[-0.04, 0.32], [-0.04, 0.72], [-0.34, 0.34]], size), 0.05, copper)
  })
}
// Only a rod, for whoever hoped it would help
export const rod = (k: Rig, size: number) => k.ball([0, 0.04, 0], 0.13 * size, copper)
