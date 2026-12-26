import { hex } from '../../kit/color.ts'
import { apply, rotate, type V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { count } from '../kit.ts'
import { MOON, type Giant, type Pose, type SleeperArt } from '../giant.ts'
import { AWAKE, horologgerhead } from './body.ts'
import { eyesIn } from './head.ts'
import { dialIn } from './shell.ts'
import { ARENA_PICTURES } from './arena.ts'
import { GLASS } from './skins.ts'
import type { Stance } from './stance.ts'

const FRAME = { width: 360, height: 256, zoom: 30, centerX: 176, baseline: 234 }
const facesUs = (at: V3) => apply(rotate([0, 20, 0]), at)
const shine = (color: string, amount: number) => ({ color: hex(color), amount, at: facesUs([0.8, 3.0, 2.8]), reach: 3, above: 0 })
const LAMP = shine('#ffcf7a', 0.5)

const beast = (stance: Partial<Stance>) => (k: Rig): Pose => {
  horologgerhead(k, { ...AWAKE, ...stance })
  return { spots: { ...Object.fromEntries(eyesIn(k).map((spot, i) => [`eye${i}`, spot])), ...dialIn(k) } }
}

const loop = (name: string, steps: number, look: (t: number) => Partial<Stance>) => count(steps).map((i): [string, Partial<Stance>] => [`${name}${i}`, look(i / steps)])
const wave = (t: number) => Math.sin(t * Math.PI * 2)
const breath = (t: number) => 0.5 - Math.cos(t * Math.PI * 2) / 2
const RAISED: Partial<Stance> = { hand: 1, rear: 0.4, open: 0.95 }
// Out of breath, springs everywhere
const JAMMED: Partial<Stance> = { jam: 1, open: 0.3 }

const POSES: [string, Partial<Stance>][] = [
  ...loop('idle', 8, (t) => ({ t, breath: breath(t) })),
  ['blink', { open: 0.04 }],
  ['lift', { hand: 0.5, rear: 0.2, open: 0.9 }],
  ...loop('up', 4, (t) => ({ ...RAISED, t, hand: 1 + wave(t) * 0.03, toll: wave(t) * 0.35, breath: breath(t) })),
  ['ring', { ring: 1, toll: 1, open: 0.25, rear: 0.2 }],
  ['toll', { slap: 1, lunge: 0.6, toll: 1, gape: 0.7, open: 0.9 }],
  ['heave', { heave: 1, rear: 0.5 }],
  ['slam', { slam: 1, lunge: 0.8, open: 0.5 }],
  ...loop('grind', 3, (t) => ({ spin: t / 2, lunge: 0.4, open: 0.35, gape: 0.15 })),
  ['wind0', { wind: 0.01, open: 0.5, rear: 0.2, toll: 0.2 }], ['wind1', { wind: 0.5, open: 0.4, rear: 0.3, toll: -0.2 }],
  ['hurt', { hurt: 1, open: 0.6 }],
  ['stuck', { ...RAISED, hand: 0.8, jam: 0.35, open: 1, gape: 0.3 }],
  ...loop('jam', 2, (t) => ({ ...JAMMED, breath: t * 2 })),
  ...loop('roar', 2, (t) => ({ gape: 1 - t * 0.3, rear: 0.8, open: 1, toll: t ? 1 : -1 })),
  ['gather', { rest: 0.35, lunge: 0.3, open: 0.2 }],
]
const awake = (look: Partial<Stance>): Giant['frames'] => Object.fromEntries(POSES.map(([name, stance]) => [name, beast({ ...look, ...stance })]))

const OPEN: Partial<Stance> = { works: 1, pace: 2, glass: GLASS.day }
const LATE: Partial<Stance> = { works: 1, pace: 2, glass: GLASS.night, lit: 1, held: false }
const LAID: Partial<Stance> = { rest: 1, open: 0, pace: 1, glass: GLASS.moon, held: false }
const SETTLE = 5

export const HOROLOGGERHEAD: SleeperArt = {
  id: 'horologgerhead',
  pictures: ARENA_PICTURES,
  giants: [
    { name: 'calm', ...FRAME, lamps: [MOON, LAMP], frames: awake({}) },
    { name: 'works', ...FRAME, lamps: [MOON, LAMP], frames: awake(OPEN) },
    { name: 'late', ...FRAME, lamps: [MOON, shine('#5fb0ff', 0.35)], frames: awake(LATE) },
    {
      name: 'end', ...FRAME, lamps: [MOON, shine('#9fdcff', 0.3)],
      frames: Object.fromEntries([
        ...loop('settle', SETTLE, (t) => ({ ...LAID, rest: t + 0.1, open: 0.5 - t * 0.6, works: Math.max(0, 0.8 - t * 1.4) })),
        ...loop('sleep', 4, (t) => ({ ...LAID, t, breath: breath(t) })),
      ].map(([name, stance]) => [name, beast(stance)])),
    },
  ],
  faces: [
    { sprite: 'horologgerhead', build: beast({ drawn: true }), middle: facesUs([-3.3, 2.35, 1.9]), radius: 1.55, portrait: { middle: facesUs([-0.9, 3.0, 0.6]), radius: 3.7 }, lamps: [MOON, LAMP] },
  ],
}
