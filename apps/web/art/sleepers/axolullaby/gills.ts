import { add, scale, unit, type V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { count, curve, lerp, mix } from '../kit.ts'
import * as skins from './skins.ts'

// Lift raises the tips, back throws them behind the head
export interface Sway { wave: (amount: number, delay: number) => number; lift: number; droop: number; back: number; swing: number; full: number; lit: boolean; lost: boolean }
interface Frond { path: V3[]; falls: number; hangs: number }

// From the top down, for the right side. Lamps hang far enough in for a phone
const FRONDS: Frond[] = [
  { path: [[1.3, 0.9, -0.7], [1.62, 1.75, -0.95], [2.1, 2.52, -0.85], [2.78, 2.84, -0.6]], falls: 0.5, hangs: 1 },
  { path: [[1.9, 0.6, -0.7], [2.7, 1.22, -0.95], [3.4, 1.68, -0.8], [4.16, 1.72, -0.55]], falls: 0.75, hangs: 0.7 },
  { path: [[2.15, 0.05, -0.6], [3.0, 0.14, -0.8], [3.85, 0.26, -0.7], [4.6, 0.1, -0.45]], falls: 0.5, hangs: 0.88 },
]
const PLUMES = 13
const thick = (t: number) => mix(0.27, 0.09, t ** 0.8)

// A stalk with a fringe on both sides, and a hook that a lamp hangs from
function frond(k: Rig, { path, falls, hangs }: Frond, { wave, lift, droop, back, full }: Sway, delay: number): V3 {
  const rise = wave(0.09, delay) + lift - droop * falls
  const line = curve(path.map(([x, y, z], step): V3 => {
    const t = step / (path.length - 1)
    return [x * (1 + full * 0.03 * t), y + rise * t * t * 1.6, z + back * t]
  }), 5)
  const steps = line.length - 1
  k.soft(0.1, () => count(steps).forEach((step) => k.limb(line[step]!, line[step + 1]!, thick(step / steps), thick((step + 1) / steps), skins.stalk)))
  for (const n of count(PLUMES)) {
    const t = 0.18 + (n / (PLUMES - 1)) * 0.78
    const at = t * steps
    const [low, high] = [line[Math.floor(at)]!, line[Math.min(steps, Math.floor(at) + 1)]!]
    const spot = lerp(low, high, at % 1)
    const ahead = unit(add(high, scale(low, -1)))
    const long = (0.36 + Math.sin(t * Math.PI) * 0.46) * (1 + full * 0.2)
    const ink = n % 2 ? skins.plume : skins.plumeDeep
    for (const way of [1, -1]) {
      const out = unit([-ahead[1] * way + ahead[0] * 0.55, ahead[0] * way + ahead[1] * 0.55 - 0.12, 0.16 * (n % 2 ? 1 : -1)])
      const sway = wave(0.07, delay + t * 0.5)
      const bend = add(spot, scale(out, long * 0.6))
      k.limb(spot, bend, 0.085, 0.07, ink)
      k.limb(bend, add(add(spot, scale(out, long)), [ahead[0] * 0.12 + sway, ahead[1] * 0.1 - 0.05 + sway, 0]), 0.07, 0.03, ink)
    }
  }
  const hook = lerp(line[Math.floor(hangs * steps)]!, line[Math.min(steps, Math.floor(hangs * steps) + 1)]!, (hangs * steps) % 1)
  return hangs < 1 ? add(hook, [0, -0.08, 0.3]) : hook
}

// Hangs from a string, and says where its light is
function lamp(k: Rig, top: V3, swing: number, lit: boolean): V3 {
  k.at({ pos: top, rot: [0, 0, swing] }, () => {
    k.limb([0, 0, 0], [0, -0.42, 0], 0.035, 0.035, skins.string)
    k.cone([0, -0.56, 0], [0, -0.32, 0], 0.27, skins.brass)
    k.ring([0, -0.6, 0], 0.23, 0.05, skins.brass)
    k.ring([0, -1.22, 0], 0.17, 0.05, skins.brass)
    k.ball([0, -1.32, 0], 0.065, skins.brass)
    k.ball([0, -0.9, 0], [0.42, 0.4, 0.42], lit ? skins.burning : skins.glass)
  })
  const { matrix } = k.prims.at(-1)!
  return [matrix[3]!, matrix[7]!, matrix[11]!]
}

// Where a lamp was, until it got too late
const frayed = (k: Rig, top: V3) => {
  k.limb(top, add(top, [0.03, -0.26, 0.02]), 0.045, 0.035, skins.string)
  k.limb(add(top, [0.03, -0.26, 0.02]), add(top, [-0.06, -0.42, 0.04]), 0.035, 0.025, skins.string)
}

// Pair 0 hangs lowest, pair 2 on top
export function gills(k: Rig, sway: Sway): Record<string, V3> {
  const spots: Record<string, V3> = {}
  k.both((side) => FRONDS.forEach((one, i) => {
    const other = side > 0 ? 0 : 0.21
    const tip = frond(k, one, sway, i * 0.13 + other)
    if (sway.lost && i === 0) {
      frayed(k, tip)
      return
    }
    spots[`lamp${(2 - i) * 2 + (side > 0 ? 1 : 0)}`] = lamp(k, tip, sway.wave(7, i * 0.17 + 0.1 + other) + sway.swing * side, sway.lit)
  }))
  return spots
}
