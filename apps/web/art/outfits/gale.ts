import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, tint, wave, type Pose, type Rig } from '../kit/rig.ts'

const brass = paint('#e8b04a', { gloss: 0.5, shade: '#5c2a45' })
const leather = paint('#9a5b34', { gloss: 0.15, shade: '#3a1a40' })
const leatherDark = paint('#6b3a2c', { gloss: 0.1, shade: '#2c1438' })
const fleeceLining = paint('#f6e6c6', { grain: 0.1 })
const glass = paint('#a9e4ee', { gloss: 0.7 })
const EAR_FLAP: V2[] = [[-0.34, 0.12], [0.34, 0.12], [0.3, -0.42], [0.12, -0.74], [-0.12, -0.74], [-0.3, -0.42]]

function flyingCap(k: Rig, p: Pose) {
  k.ball([0, 0.56, -0.12], [0.98, 0.56, 0.98], leather)
  k.tube([[0, 0.86, 0.62], [0, 1.14, 0.1], [0, 1.08, -0.5], [0, 0.72, -0.98]], 0.06, 0.06, leatherDark)
  k.ring([0, 0.5, -0.08], 0.94, 0.09, leatherDark, [-10, 0, 0])
  k.both((side) => {
    k.at({ pos: [0.97, 0.4, -0.14], rot: [0, 90, 0] }, () => k.at({ rot: [wave(p, 7, side * 0.1) - 8, 0, 0] }, () => {
      k.plate(EAR_FLAP, 0.12, leather, { round: 0.05 })
      k.plate(EAR_FLAP.map(([x, y]): V2 => [x * 0.7, y * 0.7 - 0.08]), 0.06, fleeceLining, { pos: [0, 0, -0.08], round: 0.03 })
      k.ball([0, -0.52, 0.1], [0.09, 0.09, 0.05], brass)
    }))
    k.ring([0.36, 0.72, 0.82], 0.27, 0.085, brass, [66, 16, 0])
    k.ball([0.36, 0.72, 0.81], [0.25, 0.25, 0.12], glass, [-24, 16, 0])
  })
  const sway = wave(p, 0.12, 0.2)
  const strap: V3[] = [[1.04, -0.3, -0.14], [1.14, -0.7, -0.2], [1.1 + sway, -1.06, -0.34]]
  k.tube(strap, 0.07, 0.06, leatherDark)
  k.ball(strap[2]!, [0.12, 0.13, 0.08], brass)
}

const oilskin = paint('#ffcf2e', { gloss: 0.35, shade: '#a0402c' })
const oilskinDark = paint('#e59a1c', { gloss: 0.3, shade: '#a0402c' })
const BRIM = smooth([[0, 1.14], [0.74, 0.92], [1.08, 0.2], [1.0, -0.7], [0.56, -1.5], [0, -1.66], [-0.56, -1.5], [-1.0, -0.7], [-1.08, 0.2], [-0.74, 0.92]], 3)
// Short in front, long down the neck
function rainHat(k: Rig, p: Pose) {
  k.at({ pos: [0, 0.5, -0.04], rot: [-6, 0, 5 + wave(p, 1.5, 0.2)] }, () => {
    k.plate(BRIM, 0.07, oilskin, { pos: [0, 0.08, 0], rot: [76, 0, 0], round: 0.04 })
    k.ball([0, 0.24, -0.02], [0.8, 0.62, 0.82], oilskin)
    k.ring([0, 0.22, -0.02], 0.78, 0.06, oilskinDark, [-6, 0, 0])
    k.tube([[0, 0.4, 0.76], [0, 0.82, 0.3], [0, 0.86, -0.3], [0, 0.36, -0.8]], 0.05, 0.05, oilskinDark)
    k.ball([0, 0.88, 0], [0.1, 0.07, 0.1], oilskinDark)
  })
}

const felt = paint('#34304a', { gloss: 0.3, shade: '#120c2c' })
const ribbon = paint('#8a3a52', { shade: '#2c1438' })
function bowler(k: Rig, p: Pose) {
  k.at({ pos: [0.06, 0.84, 0.1], rot: [-4, 0, -11 + wave(p, 1.5, 0.3)] }, () => {
    k.ball([0, 0.06, 0], [0.68, 0.07, 0.62], felt)
    k.ring([0, 0.09, 0], 0.62, 0.07, felt)
    k.ball([0, 0.3, 0], [0.48, 0.44, 0.48], felt)
    k.ring([0, 0.2, 0], 0.46, 0.07, ribbon)
    k.both(() => k.plate([[0, 0], [0.16, 0.1], [0.16, -0.08]], 0.05, ribbon, { pos: [0.48, 0.2, 0.04], rot: [0, 80, 0] }))
  })
}

const BANDS = ['#c9ffdc', '#6cf0a0', '#2bdc8c', '#1cc0a2', '#2496cc', '#4a63e0', '#7a45dc', '#a53fdc', '#c65fee']
const LANTERNS = ['#fff3c4', '#ffe07a', '#ffc24a', '#ff9d3a', '#f8742f', '#ea4a30', '#d22f38', '#b32342', '#d8385a']

export const OUTFITS_GALE: Outfit[] = [
  {
    // Leather Flying Cap, Festival Paper
    ids: ['kitelet', 'gustray', 'stormanta', 'auroray'], wear: flyingCap,
    skin: {
      '#f5e6bd': '#f8c545', '#f0b94d': '#f8c545', '#e4574f': '#fff1d2', '#eef4e2': '#fff6e4', '#1f4560': '#8a1730',
      '#3f9f95': '#dc3a36', '#7ccdbb': '#ffe9c2', '#2c7580': '#a92236',
      '#2f8f9c': '#dc3a36', '#22566f': '#8f1d36', '#3ba3a6': '#e2473c',
      '#27304e': '#9c1f38', '#232b48': '#b3263a', '#2fb3a8': '#f8c545', '#23606f': '#dc3a36', '#5d5f8c': '#e6b98c', '#9a9cc4': '#fff0d0',
      '#eaf2f4': '#fff3da', '#c9d6ee': '#f6d9a8', '#f0c46a': '#dc3a36', '#f6fbff': '#fff3c8', '#a9dcf6': '#f8c545', '#3c3f9a': '#7a1a38',
      ...Object.fromEntries(BANDS.flatMap((band, i) => [[band, LANTERNS[i]!], [tint(band, '#f2fff0', 0.32), tint(LANTERNS[i]!, '#fffbe0', 0.32)], [tint(band, '#34308a', 0.42), tint(LANTERNS[i]!, '#7a1a38', 0.42)]])),
    },
  },
  {
    // Yellow Rain Hat, Clearing Up
    ids: ['cumulamb', 'nimbaram'], wear: rainHat,
    skin: {
      '#f3f4f7': '#ffd9bd', '#bccdea': '#d3b6f0', '#6d7fb5': '#a184d0', '#f2b8a6': '#ffc2cf', '#3d4675': '#6d4a98', '#e4574f': '#7cc4ee',
      '#44507f': '#7d62b4', '#d9dfee': '#f3e9fb', '#8e96c4': '#ffc6a4', '#555c93': '#c3a0e8', '#7fd4f5': '#c4e4ff', '#efe3c8': '#fff4e2', '#5fa7b8': '#f796a4',
      '#a6b1d2': '#c9b2e6', '#7f8cbc': '#9a80c8', '#5d6496': '#b792d8', '#3a4076': '#8a68b4', '#c6cfec': '#ffd9bd',
    },
  },
  {
    // Borrowed Bowler, Old Squeezebox
    ids: ['bellowhale'], wear: bowler,
    skin: {
      '#2f6f9f': '#c4243c', '#8fc6d8': '#f9e7c4', '#a9dccb': '#fff3da', '#4d9aa3': '#d8a070', '#a8623c': '#6b1f34',
    },
  },
]
