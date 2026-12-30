import type { Rig } from '../../kit/rig.ts'
import { hex } from '../../kit/color.ts'
import type { Lamp } from '../../kit/render.ts'
import { MOON, type Giant, type Pose, type SleeperArt } from '../giant.ts'
import { count } from '../kit.ts'
import { ARENA_PICTURES } from './arena.ts'
import { AWAKE, axolullaby, type Stance } from './body.ts'
import { borrowed } from './dream.ts'
import { PROP_PICTURES } from './props.ts'
import { tail, TAILS } from './tail.ts'
import { onWater } from './water.ts'

type Frames = Giant['frames']
const LYING = { width: 320, height: 256, zoom: 30, centerX: 160, baseline: 214 }
const STANDING = { ...LYING, height: 292, baseline: 250 }
const TAIL = { width: 200, height: 176, zoom: 30, centerX: 92, baseline: 146 }

// The sky it dreams of, and the morning that will not wait
const DREAMLIGHT: Lamp[] = [{ color: hex('#ff9ee0'), amount: 0.42, from: [-0.8, -0.25, 0.1], above: 0.5 }, { color: hex('#a9b6ff'), amount: 0.4, from: [0.7, 0.6, -0.5], above: 0.55 }]
const DAWN: Lamp[] = [{ color: hex('#ff9d5a'), amount: 0.6, from: [0.95, 0.12, -0.35], above: 0.5 }, { color: hex('#4f7fb0'), amount: 0.3, from: [-0.9, 0.1, -0.2], above: 0.55 }]

const beast = (stance: Partial<Stance>) => (k: Rig): Pose => ({ spots: axolullaby(k, { ...AWAKE, ...stance }) })
const framesOf = (poses: Record<string, Partial<Stance>>): Frames => Object.fromEntries(Object.entries(poses).map(([name, stance]) => [name, beast(stance)]))
const looped = (name: string, frames: number, look: Partial<Stance>) =>
  Object.fromEntries(count(frames).map((i) => [`${name}${i}`, { ...look, t: i / frames, breath: 0.5 - Math.cos((i / frames) * Math.PI * 2) / 2 }]))

// Open is how far its lids are apart as long as nothing happens
function moods(look: Partial<Stance> & { open: number }): Frames {
  const { open, up } = look
  // On two legs there is more of it to hide
  const deep = (sunk: number) => sunk * (up ? 2.1 : 1)
  return framesOf(Object.fromEntries(Object.entries({
    ...looped('idle', 8, {}),
    blink: { open: 0 }, rear: { rear: 1, open: open && 1.05 }, lunge: { lunge: 1 }, swell: { swell: 1, open: open * 0.6 }, burst: { burst: 1, swell: 0.7, open: open && 1.05 },
    hush: { hush: 1, open: open && 1 }, blow: { blow: 1, open: 0, lunge: 0.4 }, hurt: { hurt: 1 },
    // Where was I? Even a dreamer looks up for that
    daze0: { daze: 1, open: 1.1, oh: 0.3, turn: -17 }, daze1: { daze: 0.9, open: 1.1, oh: 0.34, turn: 15, t: 0.5, breath: 1 },
    sing0: { oh: 0.9, burst: 0.7, swell: 0.4, rear: 0.4, open: open && 0.9 }, sing1: { oh: 0.5, burst: 0.5, swell: 0.8, rear: 0.55, open: open && 0.7, t: 0.35 },
    yawn0: { yawn: 0.78, swell: 0.3 }, yawn1: { yawn: 1, swell: 0.5, t: 0.3 },
    under0: { sunk: deep(2.05), open: 0 }, under1: { sunk: deep(1.95), open: 0, t: 0.5, breath: 1 }, rise0: { sunk: deep(1.2), open: 0.3 * Number(open > 0), t: 0.2 }, rise1: { sunk: deep(0.4), open: open * 0.8, t: 0.3 },
  } satisfies Record<string, Partial<Stance>>).map(([name, stance]) => [name, { ...look, ...stance }])))
}

// Back into bed. The lamps go out in the browser, one by one
const ENDING = framesOf(Object.fromEntries(Object.entries<Partial<Stance>>({
  settle0: { up: true, sunk: 1.2, open: 0.7, yawn: 0.5 }, settle1: { up: true, sunk: 3.2, open: 0.3, daze: 0.4 },
  settle2: { yawn: 0.8, sunk: 0.4 }, settle3: { rest: 0.6, open: 0.34, sunk: 0.1 }, settle4: { rest: 1, open: 0.14, sunk: 0.1 },
  ...looped('sleep', 4, { rest: 1, open: 0, sunk: 0.12 }),
}).map(([name, stance]) => [name, { ...stance, lost: true }])))

export const AXOLULLABY: SleeperArt = {
  id: 'axolullaby',
  pictures: { ...ARENA_PICTURES, ...PROP_PICTURES },
  giants: [
    { name: 'awake', ...LYING, lamps: [MOON], finish: onWater(LYING), frames: moods({ open: 0.76 }) },
    { name: 'dream', ...LYING, lamps: DREAMLIGHT, finish: onWater(LYING), frames: moods({ open: 0, adrift: 0.8 }) },
    { name: 'late', ...STANDING, lamps: DAWN, finish: onWater(STANDING), frames: moods({ open: 1.05, up: true, lost: true, sunk: 0.55 }) },
    { name: 'end', ...LYING, lamps: [MOON], finish: onWater(LYING), frames: ENDING },
    { name: 'tail', ...TAIL, finish: onWater(TAIL), frames: Object.fromEntries(TAILS.map((pose) => [pose, (k: Rig) => tail(k, pose)])) },
  ],
  faces: [
    { sprite: 'axolullaby', build: beast({ still: true, open: 0.8 }), middle: [0.1, 1.95, 1.4], radius: 2.75, portrait: { middle: [0, 2.4, 0], radius: 5.15 } },
    { sprite: 'borroweddream', build: borrowed, middle: [0, 2.05, 0.4], radius: 1.45, portrait: { middle: [0, 1.45, 0], radius: 2.15 }, lamps: DREAMLIGHT },
  ],
}
