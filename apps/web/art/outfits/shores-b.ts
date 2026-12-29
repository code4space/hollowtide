import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, tint, wave, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const TO_VIEWER = 34

const ash = paint('#e3b678', { gloss: 0.2 })
const bristle = paint('#2d2536', { grain: 0.16 }, ([x, y]) => (Math.abs(Math.sin(Math.atan2(x, y) * 9)) < 0.3 ? bristleTip : null))
const bristleTip = paint('#6a5b78')
const scarlet = paint('#e0413f', { gloss: 0.25 })
// Kept behind the ear, as carpenters keep a pencil
function sweepsBrush(k: Rig, p: Pose) {
  k.at({ pos: [0.98, 0.1, -0.5], rot: [-10, 0, -20 + wave(p, 2, 0.2) - p.hurt * 12] }, () => {
    k.limb([0, -0.75, 0], [0, 1.12, 0], 0.08, 0.08, ash)
    k.at({ pos: [0, 1.42, 0], rot: [0, TO_VIEWER, 0] }, () => {
      const star: V2[] = count(26).map((i) => [Math.sin((i / 26) * TAU) * (i % 2 ? 0.44 : 0.62), Math.cos((i / 26) * TAU) * (i % 2 ? 0.44 : 0.62)])
      k.plate(star, 0.16, bristle, { round: 0.04 })
      k.ball([0, 0, 0.14], [0.17, 0.17, 0.12], ash)
    })
    k.ring([0, 0.72, 0], 0.09, 0.075, scarlet)
    for (const [turn, long] of [[150, 0.5], [205, 0.62]] as const)
      k.at({ pos: [0, 0.7, 0.1], rot: [0, TO_VIEWER, turn + wave(p, 9, turn / 360)] }, () => k.plate([[-0.06, 0], [0.06, 0], [0.13, long], [0, long - 0.12], [-0.13, long]], 0.05, scarlet, { round: 0.02 }))
  })
}

const celluloid = paint('#46c08a', { gloss: 0.6, shade: '#14506a' }, ([, y]) => (y > 0.5 ? celluloidPale : null))
const celluloidPale = paint('#9be8b0', { gloss: 0.6 })
const band = paint('#3a3148', { gloss: 0.2 })
const pencil = paint('#ffc93f', { gloss: 0.2 })
const SHADE = smooth([[-0.9, 0], [-0.4, 0.12], [0.4, 0.12], [0.9, 0], [0.8, 0.5], [0.36, 0.78], [-0.36, 0.78], [-0.8, 0.5]], 3)
// For long nights at the wire
function eyeshade(k: Rig, p: Pose) {
  k.ring([0, 0.68, -0.04], 0.8, 0.085, band, [-9, 0, 0])
  k.at({ pos: [0, 0.66, 0.62], rot: [62 + wave(p, 1.5, 0.3) - p.joy * 14, 0, 0] }, () => k.plate(SHADE, 0.05, celluloid, { round: 0.03 }))
  k.at({ pos: [0.86, 0.72, -0.08], rot: [66, 0, -8] }, () => {
    k.limb([0, -0.5, 0], [0, 0.5, 0], 0.085, 0.085, pencil)
    k.cone([0, 0.5, 0], [0, 0.74, 0], 0.085, ash)
    k.ball([0, -0.56, 0], 0.09, scarlet)
  })
}

const vellum = paint('#fdf3d6', { shade: '#7a6a9c' }, ([x, y]) => (CHARTED.some(([a, b], i) => Math.hypot(x - a, y - b) < (i % 2 ? 0.05 : 0.075)) ? inkStar : Math.abs(Math.hypot(x, y + 0.2) - 0.62) < 0.022 ? inkLine : null))
const CHARTED: V2[] = [[-0.42, 0.14], [-0.2, 0.36], [0.06, 0.24], [0.28, 0.46], [0.46, 0.1], [0.02, 0.68]]
const inkStar = paint('#d8543f')
const inkLine = paint('#7f9fd0')
const vellumFold = paint('#ecd9ac', { shade: '#6a5a90' })
const HAT: V2[] = [[-0.86, 0], [0.86, 0], [0.42, 0.52], [0, 0.98], [-0.42, 0.52]]
// Folded from a chart that turned out to be wrong
function chartHat(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.72, 0.1], rot: [-6 - p.sad * 6, TO_VIEWER, 5 + wave(p, 1.5, 0.25) + p.hurt * 10] }, () => {
    for (const side of [1, -1]) {
      k.at({ pos: [0, 0, side * 0.2], rot: [side * -11, 0, 0] }, () => k.plate(HAT, 0.05, vellum, { round: 0.02 }))
      k.at({ pos: [0, -0.04, side * 0.34], rot: [side * 9, 0, 0] }, () => k.plate([[-1.06, 0], [1.06, 0], [0.84, 0.34], [-0.84, 0.34]], 0.05, vellumFold, { round: 0.02 }))
    }
    k.at({ pos: [0.62, 0.32, 0.4], rot: [0, 0, -24 + wave(p, 8, 0.1)] }, () => k.plate(smooth([[-0.05, 0], [0.05, 0], [0.16, 0.46], [0.02, 0.86], [-0.14, 0.46]], 2), 0.05, paint('#74bdea'), { round: 0.02 }))
  })
}

const pad = paint('#4fae72', { gloss: 0.2, shade: '#1c4a6a' })
const petal = paint('#fff2f6', { shade: '#a05a9c' }, ([, y]) => (y < 0.3 ? petalPink : null))
const petalPink = paint('#ffb0cc')
const pollen = paint('#ffcf52')
const PETAL = smooth([[-0.06, 0], [0.06, 0], [0.19, 0.36], [0, 0.82], [-0.19, 0.36]], 2)
// One lily, worn as if it had grown there
function lilyCrown(k: Rig, p: Pose) {
  k.ring([0, 0.6, -0.1], 0.84, 0.13, pad, [-14, 0, 0])
  for (const i of count(7)) k.at({ rot: [0, i * 51 + 14, 0] }, () => k.ball([0, 0.68, 0.88], [0.3, 0.11, 0.2], pad, [-24, 0, i % 2 ? 24 : -24]))
  k.at({ pos: [0.36, 0.98, 0.34], rot: [0, TO_VIEWER, 0], scale: 1.25 + p.joy * 0.15 }, () => {
    for (const ring of [0, 1]) for (const i of count(6)) k.at({ pos: [0, 0, ring * 0.12], rot: [0, 0, i * 60 + ring * 30 + wave(p, 3, 0.1)], scale: 1 - ring * 0.3 }, () => k.plate(PETAL, 0.09, petal, { round: 0.03 }))
    k.ball([0, 0, 0.22], [0.2, 0.2, 0.14], pollen)
  })
}

const SPOTLIT = '#fff4f0'
const at = (...pairs: [string, string][]) => Object.fromEntries(pairs)

export const SHORES_B_OUTFITS: Outfit[] = [
  {
    // The Sweep's Best Brush, Night Organ
    ids: ['chimlet', 'fumigator'], wear: sweepsBrush,
    skin: {
      '#cf7350': '#4a2c48', '#e8986c': '#e0b050', [tint('#cf7350', '#3b2b40', 0.42)]: '#3a2340', '#3b2b40': '#a8763a', '#c2513c': '#f3ead8', '#eac8a8': '#c99a46', '#e6c1a0': '#c99a46', '#98392f': '#e2d2b4',
      '#86c25c': '#a987d6', '#eef0b4': '#f8e2ee', '#5f9a4c': '#7a58ac', '#4f9468': '#7a559c', '#d9e2a0': '#ecd4e4', '#2c4640': '#e0b050',
      '#5b6a94': '#2f2540', '#465079': '#f6eedc', '#4a4560': '#e0b050', '#8f5fe0': '#d8405a',
      '#b583ee': '#ffd978', '#c8e860': '#fff0b4', '#ff93a4': '#ffc564', '#6adccb': '#ffe698', '#ffc265': '#ffb350',
    },
  },
  {
    // Operator's Eyeshade, Washing Day
    ids: ['stingalong', 'scorpylon'], wear: eyeshade,
    skin: at(
      ['#d3e052', '#f7f3ea'], ['#f3f3b4', '#ffe3d6'], ['#2f6a72', '#5f92d6'], ['#1f4653', '#3f68b4'], ['#c3d2e6', '#c98f58'], ['#c0453f', '#e0b27a'], ['#7a2438', '#b8864e'],
      ['#3e6f70', '#6d9ad8'], ['#6aa39a', '#e6eefa'], ['#a56c4c', '#d9a86e'], ['#5c3a3a', '#b07a48'], ['#7feadb', '#ff9c94'], ['#d4fff2', '#ffe0d0'], ['#e0904c', '#fff2d8'], ['#7ff0d8', '#ffb0a4'],
    ),
  },
  {
    // Folded Chart Hat, Kaleidoscope
    ids: ['monocalf', 'telescopard'], wear: chartHat,
    skin: at(['#f6e3b6', '#fff8f0'], ['#fff4d8', '#ffffff'], ['#232a56', '#5a2f86'], ['#d9983c', '#e86aa0'], ['#b06f2e', '#7a4fc4'], ['#ffd36b', '#fff0c8'], ['#74bdea', '#ff9a6a'], ['#c9eefb', '#ffe08a']),
  },
  {
    // Lily Crown, Opening Night
    ids: ['egretful'], wear: lilyCrown,
    skin: at(
      ['#c3cbdc', '#f8d3da'], ['#e9edf4', SPOTLIT], ['#28264f', '#b4213f'], ['#6b6f9c', '#ee8496'], ['#4b4a6e', '#f0b9ac'], ['#8fb9d8', '#d8405a'],
      ['#34508f', '#7c3f34'], ['#27396f', '#a55c40'], ['#a9d6ee', '#d8a04a'], ['#5f86c4', '#c47c54'], ['#f3f7ff', '#fff6d8'], ['#c9dcff', '#ffd9a0'], ['#7f9fe6', '#ff9a78'],
    ),
  },
]
