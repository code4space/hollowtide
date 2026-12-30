import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, wave, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const round = (radius: number, corners = 18): V2[] => count(corners).map((i) => [Math.cos((i / corners) * TAU) * radius, Math.sin((i / corners) * TAU) * radius])

const gold = paint('#f2bd4c', { gloss: 0.5 })
const dent = paint('#8d9dbd')
const thimble = paint('#cbd6ea', { gloss: 0.5 }, ([x, y, z]) => {
  const [column, row] = [((Math.atan2(x, z) / TAU) * 13 + 13.5) % 1 - 0.5, (y * 3.4 + 0.4) % 1 - 0.5]
  return y > 0.08 && y < 0.95 && Math.hypot(column, row) < 0.27 ? dent : null
})
const redThread = paint('#e2475a')

const thimbleHelmet = (k: Rig, p: Pose) => k.at({ pos: [0, 0.34, -0.04], rot: [-10, 0, 7] }, () => {
  k.limb([0, 0.1, 0], [0, 0.72, 0], 0.93, 0.7, thimble)
  k.ring([0, 0.12, 0], 0.93, 0.1, gold)
  k.ring([0, 1.4, 0], 0.12, 0.05, gold, [90, 0, 0])
  k.tube([[0.06, 1.46, 0], [0.34, 1.62, 0.02], [0.62 + wave(p, 0.05), 1.38, 0.04], [0.72 + wave(p, 0.08, 0.1), 1.08, 0.06]], 0.06, 0.05, redThread)
})

const crimson = paint('#c4304d')
const visor = paint('#33284e', { gloss: 0.6 })
const plume = paint('#fff7ea', {}, ([, y]) => (y > 0.7 ? crimson : null))
const visorShape = smooth([[-0.62, 0], [-0.4, 0.34], [0, 0.46], [0.4, 0.34], [0.62, 0]], 3)
const badge: V2[] = count(10).map((i) => [Math.sin((i / 10) * TAU) * (i % 2 ? 0.1 : 0.22), Math.cos((i / 10) * TAU) * (i % 2 ? 0.1 : 0.22)])

const bandleader = (k: Rig, p: Pose) => k.at({ pos: [0, 0.82, 0], rot: [-8, 0, -6] }, () => {
  for (const [y, radius] of [[0.06, 0.6], [0.24, 0.62], [0.42, 0.65]] as const) k.plate(round(radius), 0.18, crimson, { pos: [0, y, 0], rot: [90, 0, 0], round: 0.03 })
  k.ring([0, 0, 0], 0.62, 0.07, gold)
  k.ring([0, 0.5, 0], 0.65, 0.05, gold)
  k.plate(visorShape, 0.06, visor, { pos: [0, 0, 0.42], rot: [78, 0, 0], round: 0.03 })
  k.plate(badge, 0.08, gold, { pos: [0, 0.28, 0.68], round: 0.02 })
  const nod = wave(p, 0.06, 0.15)
  k.tube([[0, 0.46, 0.5], [0, 0.94, 0.52], [nod * 0.6, 1.26, 0.4]], 0.14, 0.23, plume)
  k.limb([nod * 0.6, 1.26, 0.4], [nod, 1.32, 0], 0.23, 0.1, crimson)
})

const paper = paint('#ff6a5e', {}, ([, y, z]) => (z < 0 ? paperShade : y < -0.5 ? paperRim : null))
const paperRim = paint('#fff3d6')
const paperShade = paint('#e8c9a0')
const stick = paint('#e0b070')

const smallUmbrella = (k: Rig, p: Pose) => k.at({ pos: [0.62, 0.56, 0.36], rot: [10, 0, -34 + wave(p, 4, 0.1)], scale: 1.25 }, () => {
  k.limb([0, -0.1, 0], [0, 1.02, 0], 0.055, 0.045, stick)
  for (const i of count(6)) k.at({ pos: [0, 1.04, 0], rot: [0, i * 60, 0] }, () =>
    k.plate([[-0.03, 0], [0.03, 0], [0.42, -0.7], [0, -0.64], [-0.42, -0.7]], 0.03, paper, { pos: [0, 0, 0.02], rot: [-62, 0, 0], round: 0.03 }))
  k.ball([0, 1.08, 0], 0.09, gold)
})

const cork = paint('#d9a066', { grain: 0.1 }, ([x, y, z]) => (Math.sin(x * 9 + y * 5) * Math.sin(z * 8 + 2) * Math.sin(y * 13 + x * 3) > 0.42 ? corkDark : null))
const corkDark = paint('#a86f42')
const twine = paint('#f3ead2')

const corkStopper = (k: Rig, p: Pose) => k.at({ pos: [0, 0.8, 0], rot: [-6, 0, -12 + wave(p, 3, 0.2)] }, () => {
  k.box([0, 0.5, 0], [0.7, 0.56, 0.7], 0.3, cork)
  k.ring([0, 0.16, 0], 0.72, 0.1, twine)
  k.tube([[0.5, 0.16, 0.56] as V3, [0.72, -0.1, 0.7], [0.78 + wave(p, 0.06), -0.42, 0.72]], 0.07, 0.06, twine)
})

export const OUTFITS_C: Outfit[] = [
  {
    ids: ['threadle', 'loominous'],
    wear: thimbleHelmet,
    skin: {
      '#6d4fa8': '#f4a9b8', '#553a8c': '#dc7f9c', '#a88be0': '#ffd9cf', '#e9d9f6': '#fff8ec', '#5f4596': '#e88fa9',
      '#dc9f62': '#fdf0d8', '#a4643f': '#f0b954', '#b9794c': '#fdf0d8', '#8a5238': '#f0b954', '#e8b45c': '#ffce5a',
      '#ffd06e': '#ffc0d0', '#ffe493': '#fff0c8', '#ffb65e': '#c79af0',
      '#4a3f96': '#4f8fd8', '#a765b8': '#86c5f0', '#f2829a': '#ff9fb8', '#ffb884': '#ffc596',
    },
  },
  {
    ids: ['trumpetal', 'elephanfare'],
    wear: bandleader,
    skin: {
      '#8ea9d6': '#eef3fd', '#7690c4': '#c9d7f0', '#c3d4ef': '#ffffff', '#58ab5c': '#8ccbe8', '#3f8a52': '#3f7fb8', '#a9dc74': '#f0fbff',
      '#77b85a': '#3f8a5a', '#ff7a5c': '#de3550', '#ffb63a': '#f3f8ff', '#ffad33': '#dbe8f8', '#b8374f': '#8f1f3a',
      '#5f66ba': '#e3eafa', '#4c509e': '#b9c8e8', '#ff7f8e': '#3c9a6c', '#ffd3c4': '#f4fffa', '#c93f63': '#2f4f9c',
      '#ffc24a': '#dbe8f8', '#ff9a3d': '#de3550', '#ffe08a': '#ffffff',
    },
  },
  {
    ids: ['parasquall', 'krakenopy'],
    wear: smallUmbrella,
    skin: {
      '#8c3275': '#4ba6e8', '#b14e95': '#7cc6f6', '#c3ea54': '#ff9482', '#e2f98c': '#ffc2ae', '#f3d9ec': '#ffffff', '#d9b65a': '#fdfdff',
      '#4fc0bd': '#ffd660', '#2f8f9b': '#f0a83c', '#a5ebdc': '#fff3c6', '#7ad9cf': '#ffe894', '#3aa7ac': '#ffcd52',
      '#c96f3d': '#f0665a', '#8fe9ff': '#e9fbff', '#4a3a62': '#3f78b8',
    },
  },
  {
    ids: ['glasshush'],
    wear: corkStopper,
    skin: {
      '#9ed6b4': '#f8bf78', '#cdeccb': '#ffe7b8', '#f2f3d4': '#fff5dc', '#a8604a': '#5f9a58', '#eebc62': '#ffd75e',
      '#4fa3cf': '#f7865a', '#83c8e0': '#ffb060', '#c4ebec': '#ffdf94', '#3f7fb8': '#33286e', '#5c9fd2': '#473a8c', '#9fd0ea': '#6a4fa6',
      '#ffffff': '#fff7a0', '#c9f1ff': '#fff1c8',
    },
  },
]
