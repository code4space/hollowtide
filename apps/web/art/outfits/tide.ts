import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2

const roping = paint('#c99a4e')
const buoyRed = paint('#d5452f', { gloss: 0.3 })
const buoyWhite = paint('#fff8e8', { gloss: 0.2 })

// Hangs on whatever its wearer already has
export function lifebuoy(k: Rig, reach: number, thick: number, roped = true) {
  const at = (turn: number, far = reach): V3 => [Math.sin(turn * TAU) * far, Math.cos(turn * TAU) * far, 0]
  for (let i = 0; i < 16; i++) k.limb(at((i - 0.5) / 16), at((i + 0.5) / 16), thick, thick, i % 4 ? buoyWhite : buoyRed)
  if (roped) for (let i = 0; i < 4; i++) k.tube([0, 0.08, 0.17, 0.25].map((t, n) => at(i / 4 + t, reach + thick * (n % 3 ? 1.35 : 1))), 0.03, 0.03, roping)
}

// How far the tip of a sleepy head hangs
export const tipOf = (p: Pose) => wave(p, 0.05, 0.15) - p.strike * 0.25 + p.wind * 0.1 - (p.sleep + p.sad) * 0.16 + p.joy * wave(p, 0.12)

const signalNavy = paint('#24356b')
const signalYellow = paint('#ffcf3f')
const kerchief = paint('#ffcf3f', {}, ([x, y]) => (y < -0.1 && Math.abs(x) > 0.44 + y * 0.62 ? signalNavy : null))
const POINT: V2[] = [[-0.78, 0.12], [0.78, 0.12], [0.36, -0.42], [0, -0.92], [-0.36, -0.42]]

// Tied at the back, straightened at the front
function harbourNeckerchief(k: Rig, p: Pose) {
  k.at({ pos: [0, -0.86, 0], rot: [6, 0, 0] }, () => {
    k.ring([0, 0, 0], 0.8, 0.17, signalYellow)
    k.ring([0, -0.13, 0], 0.83, 0.07, signalNavy)
    k.plate(POINT, 0.07, kerchief, { pos: [0, -0.06, 0.9], rot: [-12 + wave(p, 3), 0, 0], round: 0.04 })
    k.ball([0, 0, -0.92], [0.2, 0.18, 0.16], signalNavy)
    k.both((side) => k.plate([[-0.06, 0.05], [0.12, 0.05], [0.42, -0.46], [0.14, -0.6]], 0.06, kerchief, { pos: [0.02, -0.02, -0.98], rot: [14 + p.strike * 30, 0, wave(p, 8, side * 0.12)], round: 0.03 }))
  })
}

const reedDark = paint('#6f8f3e')
const straw = paint('#e2cd7e')
const cattail = paint('#7d4a2c', { grain: 0.12 })
const plaited = paint('#a3b95a', {}, ([x, y, z]) => {
  const course = Math.floor(y * 2)
  return y * 2 - course < 0.26 ? reedDark : Math.sin(Math.atan2(x, z) * 5 + course * Math.PI) > 0.72 ? straw : null
})

function reedNightcap(k: Rig, p: Pose) {
  const tip = tipOf(p) / 0.55
  k.soft(0.14, () => {
    k.limb([0, 0.62, -0.02], [0, 1.0, -0.05], 0.94, 0.62, plaited)
    k.tube([[0, 1.0, -0.05], [0.09, 1.4, -0.1], [0.44, 1.64 + tip * 0.4, -0.12], [0.9, 1.56 + tip, -0.06], [1.24, 1.1 + tip, 0.04]], 0.56, 0.2, plaited)
  })
  k.ring([0, 0.42, -0.02], 0.94, 0.14, straw)
  k.at({ pos: [1.3, 0.98 + tip * 1.2, 0.06] }, () => {
    k.limb([0, -0.02, 0], [0.02, -0.52, 0], 0.17, 0.17, cattail)
    k.cone([0.02, -0.66, 0], [0.03, -0.94, 0], 0.06, straw)
    k.both((side) => k.plate([[0, 0], [0.16, -0.2], [0.2, -0.62], [0.06, -0.3]], 0.04, reedDark, { pos: [0.04, 0.04, 0.04], rot: [0, 0, wave(p, 6, side * 0.1)] }))
  })
}

const bellBrass = paint('#f2bd45', { gloss: 0.6 }, ([, y]) => (y > 0.66 && y < 0.86 ? bellRim : null))
const bellRim = paint('#b9782a', { gloss: 0.4 })
const cord = paint('#f4ead6')
const bell = (k: Rig, at: V3, size: number, swing: number) => k.at({ pos: at, rot: [swing * 0.6, 0, swing], scale: size }, () => {
  k.ball([0, -0.08, 0], 0.16, cord)
  k.limb([0, -0.5, 0], [0, -0.96, 0], 0.4, 0.58, bellBrass)
  k.ball([swing * 0.008, -1.56, 0], 0.2, bellRim)
})

// They know first
function tideBells(k: Rig, p: Pose) {
  const swing = wave(p, 9) + p.wind * 34 - p.strike * 24 + p.walk * wave(p, 16, 0.2)
  k.tube([[-1.42, 1.5, -0.56], [-0.7, 1.12, -0.2], [0, 1.0, -0.06], [0.7, 1.12, -0.2], [1.42, 1.5, -0.56]], 0.07, 0.07, cord)
  bell(k, [0, 1.0, 0.0], 0.44, swing * 0.6)
  k.both((side) => bell(k, [2.3, 1.72, -0.5], 0.5, swing * side))
}

export const TIDE_OUTFITS: Outfit[] = [
  {
    ids: ['brinepup', 'brinehelm', 'maelshield', 'buccanotter'],
    wear: harbourNeckerchief,
    skin: {
      '#2f8fb8': '#d5452f', '#f6e7c6': '#fff4d8', '#e0705a': '#f7ecd2', '#fbd3a2': '#e5a93c', '#f2a65a': '#f7e3b4', '#d97a45': '#d59a3a',
      '#fbe3c4': '#fff8e8', '#e58a6c': '#d5452f', '#7a5a4a': '#c99a4e', '#2b6f9c': '#c23a28', '#c9583f': '#2c4a78', '#f7e6c8': '#fff6e0',
      '#8e2f45': '#27406e', '#6b2238': '#1b2f55', '#742840': '#203660', '#d98a86': '#f3b9a0', '#d8785e': '#d5452f', '#f7d9d2': '#f3e3c2',
    },
  },
  {
    ids: ['dewmote', 'medusong'],
    wear: reedNightcap,
    skin: {
      '#74cbe4': '#2f489c', '#b5eeec': '#93abe4', '#f08fae': '#b9c5e3', '#fbc3cf': '#f1f5ff', '#f5a3b5': '#8a83dc', '#dff8fb': '#f3efcf', '#effaf6': '#cddaf6', '#3a2a48': '#141b42',
      '#ef9fb8': '#33479a', '#fbe0cf': '#dbe3f5', '#ffe9a8': '#d3e4ff', '#e5a93c': '#c3cde2', '#bfeaf0': '#9db0ec', '#5d6fcb': '#26357a', '#8f9ee8': '#b7c4ea',
    },
  },
  {
    ids: ['strandelope'],
    wear: tideBells,
    skin: {
      '#2f93c0': '#ec94a8', '#22649f': '#c0688f', '#77d2dc': '#fdd3c8', '#c4f4ee': '#fff3e2', '#6cc9d6': '#f8bdb6', '#ff9a3c': '#fff2a6', '#effaf6': '#fff7ee',
      '#ee6f7c': '#f3e8da', '#ffc1a8': '#ffd894', '#5fae6b': '#e9b85c', '#3a2a48': '#5a2c4a',
    },
  },
]
