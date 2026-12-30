import { hex } from '../../kit/color.ts'
import type { V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { count } from '../kit.ts'
import { MOON, type Giant, type Pose, type SleeperArt } from '../giant.ts'
import { ARENA_PICTURES } from './arena.ts'
import { PROP_PICTURES } from './props.ts'
import { anchorArm, hatchArm, showAnchor } from './arms.ts'
import { AWAKE, eyesIn, harrowhull, type Stance } from './body.ts'

const FRAME = { width: 304, height: 232, zoom: 30, centerX: 152, baseline: 212 }
const lantern = { color: hex('#ffb04a'), amount: 0.6, at: [-2.6, 4.1, 2.2] as V3, reach: 2.6, above: 0 }
const sea = { color: hex('#59d6ff'), amount: 0.4, from: [-0.8, -0.1, -0.2] as V3, above: 0.55 }

const beast = (stance: Partial<Stance>) => (k: Rig): Pose => {
  harrowhull(k, { ...AWAKE, ...stance })
  return { spots: Object.fromEntries(eyesIn(k).map((spot, i) => [`eye${i}`, spot])) }
}

const IDLE = 8
const breathing = (look: Partial<Stance>) => count(IDLE).map((i): [string, Partial<Stance>] => {
  const t = i / IDLE
  return [`idle${i}`, { ...look, t, breath: 0.5 - Math.cos(t * Math.PI * 2) / 2 }]
})
function moods(look: Partial<Stance>): Giant['frames'] {
  const poses: [string, Partial<Stance>][] = [
    ...breathing(look),
    ['blink', { open: 0.06 }], ['rear', { rear: 1, open: 1.05 }], ['lunge', { lunge: 1 }], ['swell', { swell: 1, open: 0.55, rear: 0.3 }], ['burst', { burst: 1, lunge: 0.35 }],
    ['hurt', { hurt: 1 }], ['daze0', { daze: 1, open: 0.5 }], ['daze1', { daze: 0.9, open: 0.42, t: 0.5, breath: 1 }],
    ['roar0', { roar: 1, rear: 0.5, open: 1.12 }], ['roar1', { roar: 0.9, rear: 0.4, open: 1.12, t: 0.3, swell: 0.3 }], ['dig0', { dig: 1, lunge: 0.5 }], ['dig1', { dig: 1, lunge: 0.6, t: 0.4, roar: 0.3 }],
  ]
  return Object.fromEntries(poses.map(([name, stance]) => [name, beast({ ...look, ...stance })]))
}

// It lets go of the anchor, then lies down
const SETTLE = [0.12, 0.3, 0.52, 0.76, 1]
const ending: Giant['frames'] = Object.fromEntries([
  ...SETTLE.map((rest, i): [string, Giant['frames'][string]] => [`settle${i}`, beast({ bare: true, lit: 0.4, rest, open: Math.max(0, 0.8 - rest) })]),
  ...count(4).map((i): [string, Giant['frames'][string]] => [`sleep${i}`, beast({ bare: true, rest: 1, open: 0, t: i / 4, breath: 0.5 - Math.cos((i / 4) * Math.PI * 2) / 2 })]),
])

const ARM = { width: 192, height: 208, zoom: 30, centerX: 120, baseline: 188 }
type Sculpture = typeof anchorArm
const posing = (build: Sculpture, lit: number, looping: Record<string, number>, still: string[]): Giant['frames'] => {
  const pose = (name: string, t: number) => (k: Rig): Pose => {
    const { grip, front } = build(k, { t, pose: name, lit })
    return { spots: grip ? { grip } : {}, front }
  }
  return Object.fromEntries([
    ...Object.entries(looping).flatMap(([name, frames]) => count(frames).map((i): [string, Giant['frames'][string]] => [`${name}${i}`, pose(name, i / frames)])),
    ...still.map((name): [string, Giant['frames'][string]] => [name, pose(name, 0)]),
  ])
}

export const HARROWHULL: SleeperArt = {
  id: 'harrowhull',
  pictures: { ...ARENA_PICTURES, ...PROP_PICTURES },
  giants: [
    { name: 'deck', ...FRAME, lamps: [MOON, lantern], frames: moods({}) },
    { name: 'bare', ...FRAME, frames: moods({ bare: true }) },
    { name: 'lit', ...FRAME, lamps: [MOON, sea], frames: moods({ bare: true, lit: 1 }) },
    { name: 'end', ...FRAME, frames: ending },
    ...[0, 1].flatMap((lit): Giant[] => [
      { name: lit ? 'anchorarm-lit' : 'anchorarm', ...ARM, frames: posing(anchorArm, lit, { idle: 6, raised: 4, open: 4 }, ['back', 'sweep', 'lift', 'drop', 'hurt', 'sinking', 'down']) },
      { name: lit ? 'hatcharm-lit' : 'hatcharm', ...ARM, frames: posing(hatchArm, lit, { idle: 6, grope: 4, grip: 4, open: 4 }, ['back', 'slam', 'grab', 'squeeze', 'hurt', 'sinking', 'down']) },
    ]),
    { name: 'anchor', width: 72, height: 88, zoom: 30, centerX: 36, baseline: 14, frames: { hang: showAnchor } },
  ],
  faces: [
    { sprite: 'harrowhull', build: beast({ pupils: true }), middle: [-0.1, 3.3, 1], radius: 1.7, portrait: { middle: [0, 3.2, 0], radius: 4.1 }, lamps: [MOON, lantern] },
    { sprite: 'anchorarm', build: (k) => anchorArm(k, { t: 0, pose: 'idle', lit: 0 }), middle: [-0.8, 2.9, 0.6], radius: 1.8, portrait: { middle: [-0.2, 2.2, 0.4], radius: 2.6 } },
    { sprite: 'hatcharm', build: (k) => hatchArm(k, { t: 0, pose: 'idle', lit: 0 }), middle: [-0.5, 2.5, 0.6], radius: 1.7, portrait: { middle: [0, 2.0, 0.4], radius: 2.5 } },
  ],
}
