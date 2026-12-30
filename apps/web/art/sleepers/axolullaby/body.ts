import type { V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { curve, TAU } from '../kit.ts'
import { eyesIn, face } from './face.ts'
import { gills } from './gills.ts'
import { lily, lilyPad, tendril } from './growth.ts'
import * as skins from './skins.ts'

// Every number is 0 while it only breathes
export interface Stance {
  // Turns 0 to 1 over one idle loop
  t: number
  breath: number
  // How far the lids are apart, 1 wide awake
  open: number
  rear: number
  lunge: number
  swell: number
  burst: number
  hurt: number
  daze: number
  yawn: number
  // One finger at its lips
  hush: number
  // Chin on its hands
  rest: number
  // Out of bed, on two legs
  up: boolean
  // Mouth round, for a note
  oh: number
  // Lips round as well, somebody has to put the light out
  blow: number
  // Head to one side, in degrees
  turn: number
  // The upper lamps have burnt out
  lost: boolean
  // Gills float as they do in a dream
  adrift: number
  // How deep it is under, in units
  sunk: number
  // Pupils and lights are drawn in the browser, except on portraits
  still: boolean
}
export const AWAKE: Stance = { t: 0, breath: 0, open: 1, rear: 0, lunge: 0, swell: 0, burst: 0, hurt: 0, daze: 0, yawn: 0, hush: 0, rest: 0, up: false, lost: false, oh: 0, blow: 0, turn: 0, adrift: 0, sunk: 0, still: false }
const waveOf = (s: Stance) => (amount: number, delay = 0) => Math.sin((s.t - delay) * TAU) * amount * (1 - s.rest * 0.5)

// An island that breathes
function lying(k: Rig, s: Stance) {
  const rise = s.breath * 0.07 + s.swell * 0.14
  k.soft(0.5, () => {
    k.ball([-0.75, 1.75 + rise, -2.6], [2.2, 1.75 + rise, 1.9], skins.skin)
    k.ball([-1.6, 1.3 + rise * 0.6, -4.4], [1.9, 1.5, 1.8], skins.skin)
    k.ball([0, 0.5, -0.6], [2.2, 1.1, 1.6], skins.plain)
  })
  const top = rise * 2
  lilyPad(k, [-0.9, 3.46 + top, -2.5], 0.95, [8, 0, 6], 30)
  lilyPad(k, [0.45, 3.2 + top, -2.9], 0.78, [10, 0, -20], 190)
  lilyPad(k, [-2.1, 2.95 + top, -2.3], 0.62, [10, 0, 28], 110)
  lily(k, [-0.6, 3.54 + top, -2.4], 0.78, [14, 0, -4])
  lily(k, [-1.75, 3.1 + top, -2.2], 0.46, [18, 20, 18], 0.8)
}

const BLANKET = [[1.35, 3.45, -0.25, 0.8, 34], [1.8, 2.75, -0.45, 0.86, 52], [2.0, 1.95, -0.5, 0.92, 60], [2.15, 1.1, -0.45, 0.96, 60], [2.35, 0.25, -0.3, 0.9, 50]] as const
// Stands there in the middle of the night, with its blanket round its shoulders
function standing(k: Rig, s: Stance, wave: ReturnType<typeof waveOf>) {
  const full = s.breath * 0.05 + s.swell * 0.16
  k.soft(0.5, () => {
    k.ball([0, 0.9, -0.3], [1.75 + full, 1.8, 1.4], skins.plain)
    k.ball([0, 2.2, -0.2], [1.45 + full, 1.3 + full, 1.15], skins.plain)
    k.ball([0, 3.3, 0.0], [1.15, 0.9, 0.9], skins.plain)
  })
  k.both((side) => {
    const drift = wave(0.05, side > 0 ? 0.1 : 0.4)
    tendril(k, [[0.9, 3.7, -0.5], [1.7, 3.1, -0.7], [2.0 + drift, 2.0, -0.8], [2.2 + drift, 0.8, -0.8], [2.7, -0.3, -0.7]])
    BLANKET.forEach(([x, y, z, size, lean], i) => lilyPad(k, [x + drift * (i / 4), y, z], size, [lean, 0, -34 + i * 7], i * 73 + side * 20))
    lily(k, [1.75, 3.05, 0.3], 0.42, [44, 0, -34], 0.9)
    if (side > 0) lily(k, [2.45 + drift, 0.9, 0.3], 0.5, [58, 0, -14])
  })
}

const FINGERS = [[-46, 0.6], [-16, 0.78], [14, 0.78], [44, 0.62]] as const
// Hands of somebody very small, only far too large
function hand(k: Rig, at: V3, rot: V3, spread = 1) {
  k.at({ pos: at, rot, scale: 1.05 }, () => k.soft(0.12, () => {
    k.ball([0, 0, 0], [0.42, 0.24, 0.4], skins.plain)
    for (const [angle, long] of FINGERS) k.at({ rot: [0, angle * spread, 0] }, () => {
      k.limb([0, 0, 0.2], [0, 0.02, long], 0.17, 0.12, skins.plain)
      k.ball([0, 0.02, long + 0.04], [0.17, 0.13, 0.16], skins.blush)
    })
  }))
}
const sleeve = (k: Rig, path: V3[]) => k.soft(0.2, () => k.tube(curve(path, 4), 0.46, 0.27, skins.plain))

// Up to the lips, and not a sound now
function shush(k: Rig, [hx, hy, hz]: V3, up: boolean) {
  const fist: V3 = [hx - 0.1, hy - 1.42, hz + 2.05]
  sleeve(k, up ? [[-1.15, 3.1, 0.4], [-2.0, 2.3, 1.5], [-1.2, 2.6, 2.6], fist] : [[-1.9, 0.8, 0.4], [-2.0, 0.35, 1.7], [-1.3, 0.2, 2.7], fist])
  k.soft(0.12, () => {
    k.ball(fist, [0.42, 0.38, 0.34], skins.plain)
    k.limb(fist, [hx - 0.02, hy - 0.42, hz + 2.2], 0.19, 0.15, skins.plain)
    k.ball([hx - 0.02, hy - 0.34, hz + 2.2], [0.18, 0.2, 0.17], skins.blush)
    for (const x of [-0.26, 0.0, 0.26]) k.ball([fist[0] + x, fist[1] - 0.08, fist[2] + 0.3], [0.17, 0.2, 0.14], skins.plain)
  })
}

function arms(k: Rig, s: Stance, head: V3, wave: ReturnType<typeof waveOf>) {
  if (s.hush) shush(k, head, s.up)
  k.both((side) => {
    if (s.hush && side < 0) return
    const drift = wave(0.09, side > 0 ? 0 : 0.35)
    if (!s.up) {
      const lift = s.rear * 0.5 + s.yawn * 0.1
      sleeve(k, [[2.0, 0.75, 0.3], [2.5, 0.7 + lift, 1.2], [2.68, 0.3 + lift, 2.0]])
      return hand(k, [2.72, 0.14 + lift, 2.3], [4 - s.rear * 24, 8, 0], 1 + s.daze * 0.3)
    }
    // Reaches for whoever is there, to be picked up
    const [near, far] = [s.lunge, s.rear + s.daze * 0.6]
    const wrist: V3 = [2.55 - near * 0.8 + far * 0.5, 2.35 + drift + far * 0.7 - near * 0.4 - s.daze * 1.3, 2.0 + near * 0.9 - far * 0.7]
    sleeve(k, [[1.1, 3.15, 0.3], [2.05 + far * 0.2, 2.45 + drift * 0.5, 1.0], wrist])
    hand(k, [wrist[0] + 0.08, wrist[1] + 0.12, wrist[2] + 0.18], [-46 + near * 30 - far * 20 + s.daze * 70, 10 - near * 24, 0], 1.12)
  })
}

export function axolullaby(k: Rig, s: Stance): Record<string, V3> {
  const wave = waveOf(s)
  const spots: Record<string, V3> = {}
  const head: V3 = [0, (s.up ? 4.4 : 2.0) + s.breath * 0.06 + s.rear * 0.45 - s.lunge * 0.4 - s.rest * 0.62 + s.yawn * (s.up ? 0.2 : 0.62) - s.daze * 0.2, (s.up ? 0.7 : 0.9) + s.lunge * 0.8 - s.rear * 0.4 + s.blow * 0.5]
  const tilt: V3 = [(s.up ? 7 : 0) + s.lunge * 9 - s.rear * 10 - s.yawn * 13 - s.hurt * 8 + s.rest * 5 + s.blow * 6, s.turn, -3 + wave(0.9) + s.daze * 9 + s.hurt * 7 - s.hush * 6 - s.rest * 4 + s.adrift * 5]
  k.at({ pos: [0, -s.sunk, 0] }, () => {
    if (s.up) standing(k, s, wave)
    else lying(k, s)
    k.at({ pos: head, rot: tilt }, () => {
      face(k, {
        open: s.open * (1 - s.hurt) * (1 - s.yawn), puff: s.breath * 0.02 + s.swell * 0.16 + s.blow * 0.1, oh: Math.max(s.oh, s.blow * 0.3), lips: s.blow, wide: s.up, pupils: s.still,
        gape: s.yawn,
      })
      Object.assign(spots, gills(k, {
        wave, lift: s.swell * 0.32 + s.rear * 0.16 + s.burst * 0.2 + s.adrift * 0.22 - s.lunge * 0.12, droop: s.daze * 0.55 + s.hurt * 0.25 + s.rest * 0.12 + (s.up ? 0.72 : 0),
        back: s.hurt * 0.3 - s.lunge * 0.35, swing: s.lunge * 14 - s.rear * 13 + s.hurt * 20 + s.burst * 12, full: s.swell, lit: s.still, lost: s.lost,
      }))
      lilyPad(k, [0.35, 1.5, -0.35], 0.62, [6, 0, -6], 60)
      lily(k, [0.4, 1.56, -0.3], 0.42, [10, 0, -8])
    })
    arms(k, s, head, wave)
  })
  for (const [i, spot] of eyesIn(k).entries()) spots[`eye${i}`] = spot
  return spots
}
