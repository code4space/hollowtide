import type { Tier } from '@hollowtide/contracts'
import { during, glide, type RGB } from '../../../../stage/canvas'
import type { Act } from '../../show/Director'
import { BREATH, momentAt, type Grade, type Script } from '../../show/script'
import { lifted, tierLight } from '../tierLight'
import type { Aim } from './Lens'
import type { Lights } from './Mosaic'
import type { Pose } from './Rings'
import { ARMS } from './space'

const { sin, cos, exp, min } = Math

const PALE: RGB = [190, 180, 255]
const REST: Pose = { hoops: [], halo: 0, lifted: 0, pace: 1, lights: 0, chosen: null, color: PALE, sun: 1 }
// The works know it before anybody else does
const HINTS: Record<Grade, Partial<Pose>> = { 1: {}, 2: {}, 3: { pace: 5 }, 4: { pace: -8 }, 5: { pace: 3, halo: 1 }, 6: { pace: 0, sun: 0 } }
const WILD = 46
const LARGEST = 7
// The empty ring stands open, the others lie flat above it
const GATE = { lifted: 1, pace: 0.4, chosen: LARGEST, sun: 0, color: [255, 224, 150] as RGB }
// How fast they turn around somebody of this grade
const HALOS: Record<Grade, number> = { 1: 0, 2: 0, 3: 0, 4: 0.5, 5: 1, 6: 1 }

// They make room for whoever stands below
const RAISED = 0.3

// Shares of the way in which they rise like a gate
const OPENS_AT = [0.36, 0.72] as const

// Past its mark, and back: heavy things do not stop at once
export const settles = (since: number) => (since <= 0 ? 0 : 1 - exp(-since * 15) * cos(since * 26))

export function poseOf(act: Act, t: number, standing: Grade | null): Pose {
  if (act.kind === 'call') return { ...REST, pace: 1 + glide(min(1, t / 0.8)) * 3 }
  if (act.kind === 'reveal') return revealPose(act.script, t)
  if (act.kind === 'approach' || act.kind === 'decide' || act.kind === 'bait') return { ...REST, lifted: 1, pace: act.kind === 'decide' ? 0.35 : 0.7, sun: 0.6 }
  if (standing === 6) return { ...REST, ...GATE }
  return standing ? { ...REST, pace: 0.7, halo: HALOS[standing], lifted: RAISED } : REST
}

function revealPose(script: Script, t: number): Pose {
  const { grade, hint, climb, told, turned, mirror, entrance: { leap, land } } = script
  const color = lifted(tierLight(Math.max(1, momentAt(script, t).reached) as Tier), 0.25)
  if (hint && t < hint) return { ...REST, pace: 4, color, ...HINTS[grade] }
  const back = during(t, land, land + 0.5)
  if (t >= land) return grade === 6 ? { ...REST, ...GATE } : { ...REST, pace: 0.7, halo: HALOS[grade], lifted: RAISED, lights: Math.round(script.tier * (1 - back)), color }
  if (grade === 6 && t >= told) return lastPose(script, t, color)
  const hoops = climb.map((at) => settles(t - at))
  // One after the other steps aside for the large shape on the dome
  const aside = mirror === null ? 0 : glide(during(t, mirror, mirror + 0.5)) * (1 - during(t, leap - 0.3, leap))
  return { ...REST, hoops: hoops.map((hoop) => hoop * (1 - aside)), halo: 1, lifted: glide(during((t - leap) / (land - leap), ...OPENS_AT)), pace: t < turned ? 0.5 : 1.2, lights: momentAt(script, t).reached, color, sun: 0.7 }
}

// They run wild, stop dead, and then the largest of them opens like a gate
function lastPose({ told, turned }: Script, t: number, color: RGB): Pose {
  const share = during(t, told, turned)
  if (share < BREATH.dark) return { ...REST, pace: 4 + glide(share / BREATH.dark) * WILD, lights: LARGEST + 1, color, sun: 1.5 }
  return { ...REST, ...GATE, pace: share < 1 ? 0 : GATE.pace }
}

export function aimOf(act: Act, t: number): Aim {
  // Searching along the sky, from one side to the other
  if (act.kind === 'call') return { at: sin(t * 2.4 - 0.4) * 0.5 * during(t, 0.5, 1.2), focus: 0.42, power: 1.1, color: null }
  if (act.kind !== 'reveal') return { at: null, focus: act.kind === 'rest' ? 0 : 0.2, power: act.kind === 'rest' ? 1 : 0.85, color: null }
  const { script } = act
  const { told, hint, climb, entrance: { land } } = script
  if (t >= land) return { at: null, focus: 0, power: 1, color: null }
  const { reached } = momentAt(script, t)
  const wonders = hint && t < hint ? sin(t * 7) * 0.3 * (1 - t / hint) : 0
  const isGone = script.grade === 6 && (t < hint || t > told)
  return { at: wonders, focus: 0.42 + 0.58 * during(t, hint, climb.at(-1)!), power: isGone ? 0.05 : 0.95, color: reached ? tierLight(reached as Tier) : null }
}

const POWERS: Record<Grade, number> = { 1: 0.55, 2: 0.66, 3: 0.8, 4: 0.9, 5: 1, 6: 1 }
const OPENS = 0.5
const arms = (grade: Grade) => min(ARMS, grade)
const DARK: Lights = { color: PALE, arms: 0, power: 0, spin: 0, chase: 0 }

// One arm of the galaxy after the other
export function lightsOf(act: Act, t: number, standing: { grade: Grade; tier: Tier } | null, time: number): Lights {
  if (act.kind === 'call') return { ...DARK, arms: ARMS * during(t, 0.2, 1.4), power: 0.16, chase: 0.5, spin: time * 0.4 }
  if (act.kind === 'reveal') {
    const { script } = act
    const { grade, tier, told, turned, entrance: { leap } } = script
    if (t < told) return { ...DARK, arms: 0.2, power: 0.5 * during(t, 0, 0.3), color: tierLight(Math.max(1, momentAt(script, t).reached) as Tier) }
    const from = grade === 6 ? turned : told
    const open = during(t, from, Math.max(from + 0.2, from + (leap - from) * 0.8))
    return { color: tierLight(tier), arms: arms(grade) * open, power: POWERS[grade] * (grade === 6 ? open : 1), spin: time * (grade > 4 ? 0.7 : 0.3), chase: grade > 3 ? open * 0.7 : 0 }
  }
  if (!standing) return DARK
  const { grade, tier } = standing
  return { color: tierLight(tier), arms: arms(grade), power: POWERS[grade] * OPENS, spin: time * 0.22, chase: grade > 3 ? 0.35 : 0 }
}

// Between two poses, so nothing ever jumps
export function eased(from: Pose, to: Pose, dt: number): Pose {
  const step = (a: number, b: number, rate: number) => a + (b - a) * (1 - exp(-dt * rate))
  const count = Math.max(from.hoops.length, to.hoops.length)
  return {
    // They only fall into place at once, and leave it slowly
    hoops: Array.from({ length: count }, (_, i) => { const [a, b] = [from.hoops[i] ?? 0, to.hoops[i] ?? 0]; return b > 0 ? b : step(a, 0, 7) }),
    halo: step(from.halo, to.halo, 4.6), lifted: step(from.lifted, to.lifted, 5), pace: to.pace === 0 ? 0 : step(from.pace, to.pace, 5), sun: step(from.sun, to.sun, to.sun < from.sun ? 14 : 4),
    lights: to.lights, chosen: to.chosen, color: to.color,
  }
}
