import { hex } from '../../kit/color.ts'
import type { V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { MOON, type Giant, type SleeperArt } from '../giant.ts'
import { count } from '../kit.ts'
import { ARENA_PICTURES } from './arena.ts'
import { BUBBLE, bubbleFace, bubbleFrames } from './bubble.ts'
import { SHUT } from './body.ts'
import { kilnHat } from './hat.ts'
import { beast, cork, ending, gone, moods, waking, type Look } from './poses.ts'
import { PROP_PICTURES } from './props.ts'

const FRAME = { width: 320, height: 240, zoom: 30, centerX: 160, baseline: 219 }
const seam = { color: hex('#ff7a34'), amount: 0.36, from: [-0.5, -0.85, 0.3] as V3, above: 0.35 }

const BODIES: [name: string, look: Look, molten: boolean][] = [
  ['crust', {}, false],
  ['open', { crust: 0.55, hat: false, stump: true, ember: 0.08 }, true],
  ['molten', { crust: 0, hat: false, bare: true, ember: 0.13, flare: 0.2 }, true],
]
// Blown off, once and for all
const hatOff: Giant['frames'] = Object.fromEntries(count(6).map((i) => [`spin${i}`, (k: Rig) => k.at({ rot: [0, 0, i * -60] }, () => kilnHat(k, [0, -0.62, 0], [0, 1, 0], { ...SHUT, full: 0 }))]))

// Far over the horizon, and right past everybody's noses
const FAR = { width: 88, height: 88, zoom: 8, centerX: 44, baseline: 44 }
const CLOSE = { width: 400, height: 400, zoom: 42, centerX: 200, baseline: 200 }

export const FUGURNACE: SleeperArt = {
  id: 'fugurnace',
  pictures: { ...ARENA_PICTURES, ...PROP_PICTURES },
  giants: [
    ...BODIES.map(([name, look, molten]): Giant => ({ name, ...FRAME, lamps: [MOON, seam], frames: { ...moods(look), ...gone(molten), ...(molten ? {} : waking) } })),
    ...BODIES.flatMap(([name, look]): Giant[] => [
      { name: `${name}-far`, ...FAR, frames: cork(look, 8, (share) => 1 - share * 0.8) },
      { name: `${name}-close`, ...CLOSE, frames: cork(look, 5, () => 0.3) },
    ]),
    { name: 'hat', width: 92, height: 92, zoom: 30, centerX: 46, baseline: 46, lamps: [MOON, seam], frames: hatOff },
    { name: 'end', ...FRAME, lamps: [MOON], frames: ending },
    { name: 'bubble', ...BUBBLE, frames: bubbleFrames },
  ],
  faces: [
    { sprite: 'fugurnace', build: beast({ pupils: true, full: 0.3, heat: 1, ember: 0.1, open: 0.8, worry: 0.3 }), middle: [-0.1, 2.3, 1.4], radius: 2.1, portrait: { middle: [0.2, 2.9, 0], radius: 4.3 }, lamps: [MOON, seam] },
    { sprite: 'glassbubble', build: bubbleFace, middle: [0, 0, 0], radius: 1, portrait: { middle: [0, 0, 0], radius: 1 } },
  ],
}
