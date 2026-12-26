import { paint, type Rig } from '../../kit/rig.ts'
import { basalt } from './rock.ts'
import { head, veiled, type Face } from './head.ts'
import { coiled, dropping, hanging, heaped, ringed, rising, wave, type Shape } from './shapes.ts'
import { cloudOf, finOf, flesh, hideOf, MOODS, noseOf, seenThrough } from './skins.ts'
import { flipper, jointsOf, stuck, trunk, type Joint } from './trunk.ts'
import { cockerel, fish, pointer, rod, ship } from './vanes.ts'

export type Phase = 1 | 2 | 3
// Every number is 0 while it only breathes
export interface Stance {
  phase: Phase
  // Turns 0 to 1 over one idle loop
  t: number
  breath: number
  open: number
  // Its lamps while it calls, 2 for all it has
  lit: number
  rear: number
  lunge: number
  swell: number
  burst: number
  roar: number
  // The whole sky in its coils
  pull: number
  hurt: number
  // On its way down, or lying there
  falls: 'no' | 'drops' | 'lies'
  // How often it has wound itself around the rock, 3 at most
  wound: number
  // 1 while it is nothing but a long cloud
  veil: number
  spin: number
  pupils: Face['pupils']
  // Its own lightning goes through it
  xray: boolean
}
export const CALM: Stance = {
  phase: 1, t: 0, breath: 0, open: 1, lit: 0, rear: 0, lunge: 0, swell: 0, burst: 0, roar: 0, pull: 0, hurt: 0, falls: 'no', wound: 0, veil: 0, spin: 0, pupils: 'none', xray: false,
}

const HOME = { 1: rising, 2: hanging, 3: ringed }
function shapeOf(s: Stance): Shape {
  if (s.wound) return coiled(s)
  if (s.falls !== 'no') return s.falls === 'lies' ? heaped(s) : dropping(s)
  return HOME[s.phase](s)
}
const near = (joints: Joint[], share: number) => joints[Math.round((joints.length - 1) * share)]!

function vanes(k: Rig, joints: Joint[], s: Stance) {
  stuck(k, near(joints, 0.2), [0.5, 0.3, 0.2], 0.9, () => pointer(k, 0.8, 24 + s.spin * 0.7))
  stuck(k, near(joints, 0.53), [0.4, 0.5, 0.3], 0.8, () => fish(k, 0.9, -20 + s.spin))
  stuck(k, near(joints, 0.7), [-0.3, 0.2, 0], 0.9, () => ship(k, 1, 14 - s.spin * 0.8))
  stuck(k, near(joints, 0.36), [0.4, 0.6, 0], 0.9, () => rod(k, 1))
}
function gapeOf(s: Stance, limp: boolean) {
  const yell = s.roar + s.burst + s.lunge * 0.6 + s.hurt * 0.4
  return Math.min(1.1, 0.06 + yell + (s.xray ? 0.7 : 0) + (s.falls === 'drops' ? 0.8 : 0) + (limp ? 0.42 + s.breath * 0.1 : 0))
}

export function tempesteel(k: Rig, s: Stance) {
  const mood = MOODS[s.phase]
  const cloud = cloudOf(mood)
  const { at, turn, bends, limp = false, rock } = shapeOf(s)
  const joints = jointsOf(bends.map((bend) => ({ ...bend, mist: Math.max(bend.mist ?? 0, s.veil) })))
  const fin = s.xray ? flesh : finOf(mood)
  const sail = limp || s.wound ? 0.4 : 0.62 + s.roar * 0.3 + s.pull * 0.2 + (s.xray ? 0.5 : 0)
  trunk(k, joints, { hide: s.xray ? () => seenThrough : hideOf(mood), fin, cloud, sail, t: s.t, lamp: () => s.lit, finned: [0.05, 0.9] })
  if (rock) basalt(k, rock)
  if (!s.xray) vanes(k, joints, s)
  if (s.veil < 0.6) flipper(k, joints[4]!, s.roar * 0.7 + s.swell * 0.4 + wave(s, 0.12), fin)
  const face: Face = {
    gape: gapeOf(s, limp), open: s.open * (1 - s.hurt * 0.6), stern: 0.8 - s.hurt - (limp ? 1.3 : 0), charge: s.pull + s.burst * 0.4, puff: s.swell,
    spin: 28 + wave(s, 12) + s.spin, lit: s.lit, t: s.t, pupils: s.pupils, xray: s.xray,
  }
  const belly = paint(mood.belly, { light: mood.light, shade: mood.shade, contrast: 1.1 })
  k.at({ pos: at, rot: turn, scale: 1.14 }, () => {
    if (s.veil < 0.6) return head(k, noseOf(mood), belly, face)
    veiled(k, cloud, face)
    k.at({ pos: [0.1, 1.6, 0.55], rot: [-16, 0, -15] }, () => cockerel(k, 1, face.spin))
  })
}
