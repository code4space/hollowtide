import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, smooth, tint, wave, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const TO_VIEWER = 34

// These four are worn on a neck, a tail or a lens. The sculptures call wear() there

const starched = paint('#ffffff', { gloss: 0.3, shade: '#8f9cc8' })
const tieBlack = paint('#2a2436', { gloss: 0.35 })
const POINT: V2[] = [[-0.3, 0.2], [0.3, 0.2], [0.06, -0.42]]
const TIE = smooth([[-0.12, 0], [0.12, 0], [0.27, -0.78], [0, -1.12], [-0.27, -0.78]], 2)
// Around a neck of radius 1, with +y towards the chin. The tie always hangs down
const collar = (hang: number, front: V3, long = 1) => (k: Rig, p: Pose) => {
  k.ring([0, 0, 0], 1.06, 0.2, starched)
  k.ring([0, 0.14, 0], 1.0, 0.13, starched)
  k.at({ pos: front, rot: [hang, 0, 0] }, () => k.at({ rot: [0, TO_VIEWER * 0.6, 0] }, () => {
    k.both(() => k.plate(POINT, 0.07, starched, { pos: [0.27, 0.0, 0.04], rot: [0, 0, 16], round: 0.03 }))
    k.box([0, -0.12, 0.14], [0.17, 0.14, 0.1], 0.06, tieBlack)
    k.at({ pos: [0, -0.2, 0.12], rot: [0, 0, wave(p, 5, 0.2) - p.hurt * 16 + (p.special === 0.5 ? 76 : 0)], scale: long }, () => k.plate(TIE, 0.07, tieBlack, { round: 0.03 }))
  }))
}

const tin = paint('#4f8cf0', { gloss: 0.7, shade: '#2a2a6c' })
const tinPale = paint('#fff0d6', { gloss: 0.6 })
const tinRed = paint('#e0533f', { gloss: 0.6 })
const brass = paint('#f0c04e', { gloss: 0.7, shade: '#6a2c50' })
const WING = smooth([[0, 0.16], [0.3, 0.14], [0.86, -0.12], [0.36, -0.16], [0, -0.1]], 2)
// Turns round when somebody hums
const tinSwallow = (k: Rig, p: Pose) => k.at({ rot: [-6, 66 + wave(p, 5, 0.1) - (p.cast + p.joy + p.special) * 150, 0] }, () => {
  k.box([0, -0.06, 0], [0.1, 0.16, 0.14], 0.04, brass)
  k.ball([0, 0.34, 0.02], [0.27, 0.26, 0.44], tinPale)
  k.ball([0, 0.43, -0.08], [0.29, 0.23, 0.46], tin)
  k.ball([0, 0.66, 0.3], 0.24, tin)
  k.ball([0, 0.55, 0.42], 0.16, tinRed)
  k.cone([0, 0.66, 0.5], [0, 0.65, 0.78], 0.09, brass)
  k.both(() => {
    k.plate(WING, 0.05, tin, { pos: [0.24, 0.48, 0.12], rot: [0, 78, -12], round: 0.02 })
    k.limb([0.05, 0.4, -0.4], [0.24, 0.24, -1.06], 0.1, 0.03, tin)
    k.ball([0.19, 0.72, 0.4], 0.055, tieBlack)
  })
  // Wound up on Sundays
  k.limb([0, 0.62, -0.2], [0, 0.8, -0.26], 0.04, 0.04, brass)
  k.both(() => k.ring([0.09, 0.9, -0.28], 0.09, 0.04, brass, [90, 0, 0]))
})

const leather = paint('#2f2838', { gloss: 0.4, shade: '#120c24' })
const leatherEdge = paint('#54465e', { gloss: 0.4 })
const velvet = paint('#cf2f48', { shade: '#5c1240' })
const cord = paint('#8a6a4a')
const round = (radius: number): V2[] => count(22).map((i) => [Math.cos((i / 22) * TAU) * radius, Math.sin((i / 22) * TAU) * radius])
// Around a lens of radius 1. On for sleeping, off for everybody else
function lensCap(k: Rig, p: Pose) {
  if (p.sleep) {
    k.plate(round(1.1), 0.24, leather, { pos: [0, 0, 0.16], round: 0.06 })
    k.ring([0, 0, 0.28], 0.86, 0.05, leatherEdge, [90, 0, 0])
    return k.tube([[-0.7, -0.8, 0.1], [-0.86, -1.2, 0], [-0.4, -1.16, -0.3]], 0.05, 0.05, cord)
  }
  // Pushed back while its face is in something
  if (p.eat) return k.at({ pos: [0.1, 0.96, -0.72], rot: [-116, 0, 0] }, () => {
    k.plate(round(0.62), 0.24, leather, { round: 0.05 })
    k.ring([0, 0, 0.1], 0.5, 0.05, leatherEdge, [90, 0, 0])
  })
  const doffed = p.joy + p.special
  k.at({ pos: [-0.62, -0.84, 0.1], rot: [-p.sad * 30 - p.strike * 26 + p.cast * 18, 0, wave(p, 7, 0.15) + p.hurt * 18 - doffed * 62] }, () => {
    k.tube([[0, 0, 0], [0.05, -0.24, 0.04], [0.02, -0.46, 0]], 0.05, 0.05, cord)
    k.at({ pos: [0.02, -1.02, 0], rot: [0, TO_VIEWER * 0.7, 0] }, () => {
      k.plate(round(0.62), 0.24, leather, { pos: [0, 0, -0.06], round: 0.05 })
      k.plate(round(0.47), 0.05, velvet, { pos: [0, 0, 0.1], round: 0.02 })
      k.ring([0, 0, 0.09], 0.55, 0.055, leatherEdge, [90, 0, 0])
    })
  })
}

const string = paint('#c9a06a')
const vial = paint('#bfe4ee', { gloss: 0.7, shade: '#3a5a9c' }, ([, y]) => (y < 0.35 ? ink : null))
const ink = paint('#4a3fc4', { gloss: 0.7, shade: '#14103c' })
const corkLook = paint('#d6a066', { grain: 0.2 })
const label = paint('#fff4da')
// Around a thin neck of radius 1
function inkOnAString(k: Rig, p: Pose) {
  k.ring([0, 0.06, 0], 1.12, 0.17, string, [16, 0, 0])
  k.at({ pos: [0, -0.3, 1.0], rot: [p.strike * -34 - p.eat * 60 - p.sad * 20, TO_VIEWER * 0.7, wave(p, 6, 0.2) + p.hurt * 18] }, () => {
    k.limb([0, 0.1, 0], [0, -0.6, 0.1], 0.1, 0.1, string)
    k.at({ pos: [0, -1.9, 0.16], scale: 1.12 }, () => {
      k.ball([0, 0, 0], [0.86, 0.8, 0.62], vial)
      k.limb([0, 0.6, 0], [0, 0.92, 0], 0.34, 0.32, vial)
      k.ring([0, 0.94, 0], 0.32, 0.1, string)
      // Chewed on one side
      k.box([0.03, 1.16, 0], [0.25, 0.2, 0.22], 0.08, corkLook, [0, 0, -9])
      k.box([0, -0.06, 0.56], [0.38, 0.28, 0.07], 0.03, label)
      k.limb([-0.2, 0, 0.66], [0.2, -0.04, 0.66], 0.05, 0.05, ink)
    })
  })
}

const at = (...pairs: [string, string][]) => Object.fromEntries(pairs)
const WHITEWASH = at(
  ['#cf7350', '#f6f2ea'], ['#e8986c', '#3f7fd4'], [tint('#cf7350', '#3b2b40', 0.42), '#e4e4ea'], ['#3b2b40', '#d8834e'], ['#c2513c', '#f6f2ea'], ['#eac8a8', '#c4cad8'], ['#e6c1a0', '#c4cad8'], ['#98392f', '#e2e4ea'],
  ['#4a4560', '#d8834e'], ['#5b6a94', '#5a94e0'], ['#465079', '#f0f2f6'], ['#8f5fe0', '#d8834e'], ['#2c4640', '#5aa67c'], ['#4f9468', '#5fb088'], ['#d9e2a0', '#eef4d0'], ['#86c25c', '#97d67e'], ['#5f9a4c', '#6fb868'],
)

export const SHORES_B_OUTFITS: Outfit[] = [
  // Clean White Collar, Whitewash Week
  { ids: ['chimlet'], wear: collar(0, [0, -0.04, 1.2]), skin: WHITEWASH },
  { ids: ['fumigator'], wear: collar(-76, [0.62, 0.1, 0.92], 0.62), skin: WHITEWASH },
  {
    // Tin Swallows, Fairground Organ
    ids: ['stingalong', 'scorpylon'], wear: tinSwallow,
    skin: at(
      ['#d3e052', '#fcecc8'], ['#f3f3b4', '#fff8e8'], ['#2f6a72', '#d2343c'], ['#1f4653', '#a02038'], ['#c3d2e6', '#f0c04e'], ['#c0453f', '#d2343c'], ['#7a2438', '#fcecc8'], ['#ffc857', '#f0c04e'],
      ['#3e6f70', '#d2343c'], ['#6aa39a', '#fcecc8'], ['#a56c4c', '#d2343c'], ['#5c3a3a', '#f0c04e'], ['#e0904c', '#f0c04e'], ['#7feadb', '#ffd658'], ['#7ff0d8', '#ffd658'],
    ),
  },
  {
    // Leather Lens Cap, Opera Night
    ids: ['monocalf', 'telescopard'], wear: lensCap,
    skin: at(
      ['#f6e3b6', '#f6ecf6'], ['#fff4d8', '#ffffff'], ['#2c3a78', '#b8243f'], ['#232a56', '#4a1c3c'], ['#d9983c', '#eadcf0'], ['#b06f2e', '#b8243f'], ['#74bdea', '#c42c46'], ['#c9eefb', '#ffd36b'], ['#36b8d8', '#8f7ff0'], ['#9df0f4', '#e4d8ff'],
    ),
  },
  {
    // Ink on a String, The One in the Water
    ids: ['egretful'], wear: inkOnAString,
    skin: at(
      ['#c3cbdc', '#fbf7ee'], ['#e9edf4', '#ffffff'], ['#28264f', '#eab43e'], ['#6b6f9c', '#f8dc94'], ['#4b4a6e', '#d9a03c'], ['#8fb9d8', '#ffe2a0'],
      ['#f3f7ff', '#c0c6d6'], ['#c9dcff', '#98a1bc'], ['#7f9fe6', '#626c92'], ['#ffd873', '#c9a468'],
    ),
  },
]

