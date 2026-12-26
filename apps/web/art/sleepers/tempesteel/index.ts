import { hex } from '../../kit/color.ts'
import type { Lamp } from '../../kit/render.ts'
import type { Rig } from '../../kit/rig.ts'
import { MOON, type Giant, type Pose, type SleeperArt } from '../giant.ts'
import { count } from '../kit.ts'
import { ARENA_PICTURES } from './arena.ts'
import { CALM, tempesteel, type Phase, type Stance } from './body.ts'
import { eyesIn } from './head.ts'
import { PROP_PICTURES } from './props.ts'
import { PASSING, passing, tail } from './tail.ts'

const FRAME = { width: 388, height: 268, zoom: 30, centerX: 152, baseline: 236 }
// Sulphur over the sea, light inside the cloud, and the cold white of the eye
const LAMPS: Record<Phase, Lamp[]> = {
  1: [MOON, { color: hex('#ffcf6b'), amount: 0.42, from: [-0.9, -0.05, -0.35], above: 0.5 }],
  2: [{ color: hex('#c9f1ff'), amount: 0.5, from: [0.3, 0.9, -0.3], above: 0.6 }],
  3: [MOON, { color: hex('#f3feff'), amount: 0.45, from: [-0.15, 1, -0.2], above: 0.62 }],
}

// Three short, one long, and then it listens
const CALL = [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0]
const breathing = (t: number) => 0.5 - Math.cos(t * Math.PI * 2) / 2

const beast = (stance: Partial<Stance>, watches = true) => (k: Rig): Pose => {
  tempesteel(k, { ...CALM, ...stance })
  return watches ? { spots: Object.fromEntries(eyesIn(k).map((spot, i) => [`eye${i}`, spot])) } : {}
}
type Frames = Giant['frames']
const loop = (name: string, frames: number, stance: (t: number, i: number) => Partial<Stance>, watches = true): Frames =>
  Object.fromEntries(count(frames).map((i) => [`${name}${i}`, beast({ t: i / frames, breath: breathing(i / frames), ...stance(i / frames, i) }, watches)]))

function moods(phase: Phase): Frames {
  // The nearer the end, the less of it is ever dark
  const least = phase === 3 ? 1 : 0
  const pose = (stance: Partial<Stance>, watches = true) => beast({ phase, lit: least, ...stance }, watches)
  return {
    ...loop('idle', CALL.length, (_t, i) => ({ phase, lit: CALL[i]! + least })),
    blink: pose({ open: 0.05 }),
    rear: pose({ rear: 1 }), lunge: pose({ lunge: 1, lit: 1 }), swell: pose({ swell: 1, open: 0.6 }), burst: pose({ burst: 1, open: 0.8 }),
    ...loop('roar', 2, (t) => ({ phase, roar: 1 - t * 0.24, lit: 2, spin: t * 240 })),
    ...loop('pull', 2, (t) => ({ phase, pull: 1 - t * 0.2, lit: 2 - t * 2, spin: t * 120, open: 0.75 })),
    hurt: pose({ hurt: 1 }),
    struck0: pose({ xray: true, lit: 2, roar: 0.4 }, false), struck1: pose({ lit: 2, roar: 0.5, hurt: 0.3, spin: 150, open: 1.2, pupils: 'dizzy' }, false),
    drop: pose({ falls: 'drops', lit: 0, open: 1.2, spin: 200 }),
    ...loop('daze', 4, (_t, i) => ({ phase, falls: 'lies', pupils: 'dizzy', open: 0.8, spin: i * 90 }), false),
  }
}
// It was there all the time
const waking: Frames = { cloud0: beast({ veil: 1, open: 0 }, false), cloud1: beast({ veil: 1, open: 0.45 }), cloud2: beast({ veil: 0.5, open: 0.7, rear: 0.3 }) }

const SETTLE = [0.5, 1.2, 2, 2.6, 3]
const ending: Frames = {
  ...Object.fromEntries(SETTLE.map((wound, i) => [`settle${i}`, beast({ wound, open: Math.max(0, 0.7 - i * 0.18), lit: i < 2 ? 1 : 0 })])),
  ...loop('sleep', 4, () => ({ wound: 3, open: 0 }), false),
}

export const TEMPESTEEL: SleeperArt = {
  id: 'tempesteel',
  pictures: { ...ARENA_PICTURES, ...PROP_PICTURES },
  giants: [
    { name: 'low', ...FRAME, lamps: LAMPS[1], frames: { ...moods(1), ...waking } },
    { name: 'aloft', ...FRAME, lamps: LAMPS[2], frames: moods(2) },
    { name: 'eye', ...FRAME, lamps: LAMPS[3], frames: moods(3) },
    { name: 'end', ...FRAME, lamps: LAMPS[1], frames: ending },
    { name: 'tail', width: 176, height: 640, zoom: 30, centerX: 84, baseline: 620, lamps: LAMPS[2], frames: { loose: (k) => tail(k, false), lashed: (k) => tail(k, true) } },
    { name: 'passing', width: 224, height: PASSING.long * 30, zoom: 30, centerX: 122, baseline: PASSING.long * 30, turn: [0, 0, 0], lamps: LAMPS[2], frames: { body: passing } },
  ],
  faces: [
    { sprite: 'tempesteel', build: beast({ phase: 1, pupils: 'ahead', lit: 1, open: 0.95 }), middle: [-0.5, 2.85, 2.4], radius: 2, portrait: { middle: [-0.45, 2.95, 2], radius: 3.05 }, lamps: [MOON, ...LAMPS[1]] },
  ],
}
