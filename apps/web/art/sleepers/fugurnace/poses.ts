import type { Rig } from '../../kit/rig.ts'
import type { Giant, Pose } from '../giant.ts'
import { count } from '../kit.ts'
import { eyesIn, fugurnace, SHUT, type Stance } from './body.ts'
import type { Heat } from './glass.ts'
import { hollow, seam } from './lagoon.ts'

type Frames = Giant['frames']
export type Look = Partial<Stance>
const LAST = { crust: 0, hat: false, bare: true, ember: 0.12 }
export const beast = (stance: Look) => (k: Rig): Pose => {
  const spots = fugurnace(k, { ...SHUT, ...stance })
  return { spots: { ...Object.fromEntries(eyesIn(k).map((spot, i) => [`eye${i}`, spot])), ...spots } }
}

const loop = (name: string, frames: number, look: (t: number, swing: number) => Look): [string, Look][] =>
  count(frames).map((i) => [`${name}${i}`, { ...look(i / frames, 0.5 - Math.cos((i / frames) * Math.PI * 2) / 2), t: i / frames }])

// Three sizes for the time that is left, three heats for the harm it has taken in this breath
export const SIZES = [0.28, 0.64, 1]
const HEATS: [letter: string, heat: Heat, strain: number][] = [['r', 1, 0], ['y', 2, 0.45], ['n', 3, 1]]
const breathingIn = SIZES.flatMap((full, size) => HEATS.flatMap(([letter, heat, strain]) =>
  loop(`in${size + 1}${letter}`, 2, (_t, swing) => ({ full: full + swing * 0.05, heat, strain, open: 0.78 + size * 0.12, worry: 0.55 + size * 0.22 + (heat - 1) * 0.08, rear: 0.12 * swing }))))

const SETTLE = [0.1, 0.3, 0.55, 0.8, 1]
// One long breath out, and then it is only a light under the water
export const ending: Frames = Object.fromEntries([
  ...SETTLE.map((rest, i): [string, Frames[string]] => [`settle${i}`, beast({ ...LAST, heat: i < 3 ? 1 : 0, rest, full: 0.42 * (1 - rest), gape: 0.34 * (1 - rest), pout: 0.6 * (1 - rest), open: Math.max(0, 0.5 - rest * 0.8), worry: 0.9 })]),
  ...loop('sleep', 4, (_, breath) => ({ ...LAST, rest: 1, open: 0, worry: 0.9, breath: breath * 1.6, ember: 0.08 + breath * 0.2 })).map(([name, look]): [string, Frames[string]] => [name, beast(look)]),
])

export const waking: Frames = { ...Object.fromEntries([0, 0.34, 1].map((open, i) => [`seam${i}`, (k: Rig) => seam(k, open)])) }
export const gone = (molten: boolean): Frames => Object.fromEntries(count(2).map((i) => [`gone${i}`, (k: Rig) => hollow(k, i / 2, molten)]))

// Let go of, it flies like any balloon: tail first, and round and round
export const cork = (look: Look, frames: number, full: (share: number) => number): Frames => Object.fromEntries(count(frames).map((i) => [`fly${i}`, (k: Rig): Pose => {
  k.at({ pos: [0, 0, 0], rot: [0, 0, (i / frames) * 360 + 24] }, () => k.at({ pos: [0, -2, 0] }, () =>
    fugurnace(k, { ...SHUT, ...look, full: full(i / frames), heat: 2, gape: 1, pout: 0.5, open: 1.1, worry: 1.1, flare: 1, t: i / frames })))
  return {}
}]))

export function moods(look: Look): Frames {
  const poses: [string, Look][] = [
    ...loop('idle', 8, (_t, breath) => ({ breath })), ['blink', { open: 0 }],
    ['rear', { rear: 1, full: 0.12, heat: 1, open: 0.8, pout: 0.2 }], ['lunge', { lunge: 1, heat: 1, pout: 0.5, gape: 0.42, open: 0.5 }],
    ['swell', { full: 0.26, heat: 1, open: 0.12, worry: 0.9, rear: 0.3 }], ['burst', { full: 0.12, heat: 2, flare: 1, open: 0.9, worry: 0.3 }],
    ['puff', { full: 0.3, heat: 1, pout: 0.5, open: 0.35, worry: 0.6 }], ['blow', { full: 0.1, heat: 1, pout: 1, open: 0.7, worry: 0.7, lunge: 0.3 }],
    ['hurt', { hurt: 1, open: 0.3 }], ...loop('roar', 2, (t) => ({ rear: 1 - t * 0.2, full: 0.16 + t * 0.06, heat: 1, gape: 1 - t * 0.12, open: 1, flare: 0.7 + t * 0.3 })),
    ...breathingIn,
    ['peak', { full: 1.04, heat: 2, strain: 0.7, open: 0.02, worry: 1, rear: 0.3 }],
    ...loop('storm', 2, (t) => ({ full: 0.62 - t * 0.3, heat: 2, gape: 1, open: 0.4, worry: 0.2, lunge: 0.7, flare: 0.5 + t * 0.5 })),
    ['taut', { full: 1.06, heat: 3, strain: 1.5, open: 1.12, worry: 1.1 }],
    ...loop('daze', 4, (_t, breath) => ({ limp: 1, heat: 0, open: 0.34, worry: 1.1, gape: 0.26 + breath * 0.14, breath })),
    ['flop', { limp: 1.5, open: 0, worry: 1, gape: 0.5, hurt: 0.4 }],
  ]
  return Object.fromEntries(poses.map(([name, stance]) => [name, beast({ ...look, ...stance })]))
}
