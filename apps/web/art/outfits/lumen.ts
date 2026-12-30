import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

const checked = (density: number) => paint('#8fb8ea', {}, ([x, y]) => {
  const [across, down] = [((x * density + 20) % 1) < 0.5, ((y * density + 20) % 1) < 0.5]
  return across && down ? checkDeep : across || down ? null : checkPale
})
const checkDeep = paint('#2f62b8')
const checkPale = paint('#f8fbff')
const cotton = checked(2.3)
const railBrass = paint('#e6b13e', { gloss: 0.5 })
const FOLDS = [-14, 16, -12]
const RAIL = 1.1
const shut = (p: Pose) => Math.min(1, p.hurt + p.sleep + p.sad * 0.7 + (p.special === 0.5 ? 0.35 : 0))
// Drawn across in an emergency
const littleCurtain = (k: Rig, p: Pose) => {
  const closed = shut(p)
  k.limb([-1.44, RAIL, 1.02], [1.44, RAIL, 1.02], 0.07, 0.07, railBrass)
  const width = 0.13 + closed * 0.35
  const drop = 1.1 + closed * 0.5
  k.both((side) => {
    k.ball([1.5, RAIL, 1.02], 0.14, railBrass)
    k.limb([1.3, RAIL, 1.0], [1.06, 0.72, 0.2], 0.05, 0.05, railBrass)
    for (const [i, turn] of FOLDS.entries()) {
      const x = 1.42 - (i + 0.5) * width
      k.plate([[-width * 0.62, 0], [width * 0.62, 0], [width * 0.72, -drop], [-width * 0.72, -drop]], 0.07, cotton, { pos: [x, RAIL - 0.04, 1.06], rot: [wave(p, 3, i * 0.2 + side * 0.1), turn, 0], round: 0.03 })
    }
    if (!closed) k.limb([1.02, 0.5, 1.12], [1.44, 0.54, 1.12], 0.06, 0.06, checkDeep)
  })
  for (let i = 0; i < 7; i++) k.plate([[-0.21, 0.06], [0.21, 0.06], [0.22, -0.2], [0, -0.27], [-0.22, -0.2]], 0.06, cotton, { pos: [(i - 3) * 0.39, RAIL, 1.1], rot: [-8, i % 2 ? 10 : -10, 0], round: 0.03 })
}

const champion = paint('#ffd23a', { grain: 0.06 })
const championFold = paint('#e09a1e', { grain: 0.06 })
const TAIL: V2[] = [[-0.13, 0], [0.13, 0], [0.2, -0.6], [0.24, -1.12], [0.02, -0.98], [-0.18, -1.16], [-0.16, -0.5]]
const headband = (k: Rig, p: Pose) => k.at({ pos: [0, 0.4, 0], rot: [-10, 0, 0] }, () => {
  for (const [y, yarn] of [[0.09, champion], [-0.06, champion], [0.015, championFold]] as const) k.ring([0, y, 0], y === 0.015 ? 0.97 : 0.95, 0.1, yarn)
  k.at({ pos: [0.12, 0, -1.06], rot: [0, 0, 0] }, () => {
    k.ball([0, 0, 0], [0.19, 0.17, 0.15], championFold)
    k.both((side) => k.ball([0.24, 0.1, -0.02], [0.2, 0.13, 0.1], champion, [0, 0, 20 * side]))
    const flying = p.walk * 34 + p.strike * 40 + p.joy * 26 + (p.special === 1 ? 44 : 0)
    for (const [x, turn, delay] of [[-0.1, -22, 0], [0.14, 20, 0.25]] as const) k.plate(TAIL, 0.07, champion, { pos: [x, -0.04, -0.06], rot: [24 + flying + wave(p, 8, delay), 0, turn + wave(p, 6, delay)], round: 0.03 })
  })
})

const vaneBrass = paint('#d8952a', { gloss: 0.6 })
const vaneOld = paint('#80531f', { gloss: 0.4 })
const FISH: V2[] = [[-0.62, 0.2], [-0.4, 0.02], [-0.1, 0.17], [0.24, 0.17], [0.5, 0], [0.24, -0.15], [-0.1, -0.15], [-0.4, -0.02], [-0.62, -0.2]]
// It points at you
const weathervane = (k: Rig, p: Pose) => k.at({ pos: [0, 0.86, 0.3], rot: [0, 0, 4 + wave(p, 2)], scale: 1.45 }, () => {
  k.ball([0, 0.02, 0], [0.26, 0.12, 0.26], vaneOld)
  k.limb([0, 0, 0], [0, 0.78, 0], 0.055, 0.045, vaneOld)
  k.ball([0, 0.36, 0], 0.13, vaneBrass)
  const spin = 228 + wave(p, 16) + p.joy * p.t * 360 + p.sad * 24
  k.at({ pos: [0, 0.8, 0], rot: [0, spin, 0] }, () => {
    k.limb([-0.6, 0, 0], [0.56, 0, 0], 0.07, 0.07, vaneOld)
    k.cone([0.54, 0, 0], [0.92, 0, 0], 0.2, vaneOld)
    k.plate(FISH, 0.08, vaneBrass, { pos: [-0.04, 0.24, 0], round: 0.03 })
    k.ball([0.24, 0.27, 0.05], 0.035, vaneOld)
  })
})

export const OUTFITS_LUMEN: Outfit[] = [
  {
    ids: ['lampinch', 'lampincer', 'pharoclaw', 'wreckluse'],
    wear: littleCurtain,
    skin: {
      '#d9a441': '#7f98c0', '#a8762f': '#4d6290', '#ffe58a': '#ff8a7a', '#ffb347': '#ff5a4a',
      '#e8794f': '#5f80b0', '#fbe3c2': '#ffffff', '#b8453a': '#4f6c9e', '#f4d6a6': '#f6faff', '#435377': '#33426c',
      '#f1e6d2': '#f6faff', '#2f6f86': '#6f8fba', '#8f8790': '#7f94b8', '#5f9a78': '#ffffff', '#a08f8e': '#b5c8e0', '#a4413f': '#4a6496', '#4a2f3c': '#2b3658',
      '#983850': '#4f6c9e', '#e6cfa4': '#f6faff', '#8f6850': '#8fa6c8', '#6f4f45': '#647da6', '#3d9096': '#c8d9ee', '#b08462': '#a5bad6',
      '#5c6b92': '#3b4b78', '#b8623a': '#e4eefa', '#8dffc8': '#ff5a4a', '#3f7a68': '#8a4456', '#d9d2c4': '#ffffff', '#ddd3bd': '#eef4fc', '#ffcf6b': '#ff7a6a',
    },
  },
  {
    ids: ['prismite', 'prismantis'],
    wear: headband,
    skin: {
      '#f9ab8e': '#8a4fd6', '#ec7f74': '#6a3ab8', '#f5b8a4': '#b99af0', '#fbeee0': '#e6d6ff',
      '#f2788c': '#b46cf2', '#f7a94f': '#946cf2', '#f5dc6a': '#6f86f0', '#5cc7a0': '#4fb8d8', '#4f9fe0': '#4fd8b0', '#9a78e0': '#7cf08c', '#ee6fb0': '#b6ff9a',
      '#f2c55a': '#c8f0e0', '#e2504f': '#5fe0a0',
    },
  },
  {
    ids: ['halcyora'],
    wear: weathervane,
    skin: {
      '#2f86c4': '#2b3478', '#8fd8ec': '#b8c4ea', '#fffaf0': '#eef2ff', '#f29a52': '#8b98cc', '#235a98': '#181d4c', '#f6bd45': '#d3dbf2', '#e8683f': '#a3aed2',
    },
  },
]
