import type { V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave } from '../kit/rig.ts'

const TAU = Math.PI * 2

const checked = paint('#d8363f', { shade: '#5a1638' }, ([x, y, z]) => ((Math.floor((Math.atan2(x, z) / TAU + 1) * 22) + (y > 0 ? 1 : 0)) % 2 ? checkWhite : null))
const checkWhite = paint('#fff0e2', { shade: '#a8607a' })
const bellBrass = paint('#eab648', { gloss: 0.8, shade: '#6a3038', light: '#fff6c8' })
const bellDark = paint('#8a5228', { gloss: 0.4, shade: '#3a1a30' })

// Worn at the neck: the ring lies round it, down is 58 degrees back
const NECK = 58
const dinnerBell: Outfit['wear'] = (k, p) => {
  k.ring([0, 0, 0], 1, 0.13, checked)
  k.at({ pos: [0, 0.02, 1.04], rot: [-NECK, 0, 0] }, () => k.at({ rot: [wave(p, 5, 0.2), 0, 7 + wave(p, 9) + p.walk * wave(p, 12, 0.3)] }, () => {
    k.both(() => k.at({ rot: [0, 0, -38] }, () => k.ball([0.26, 0.05, 0.04], [0.26, 0.13, 0.09], checked)))
    k.limb([0, 0.02, 0.06], [0, -0.14, 0.08], 0.09, 0.09, bellDark)
    k.ball([0, -0.32, 0.1], [0.27, 0.25, 0.26], bellBrass)
    k.limb([0, -0.36, 0.1], [0, -0.6, 0.1], 0.27, 0.36, bellBrass)
    k.ring([0, -0.62, 0.1], 0.36, 0.07, bellBrass)
    k.ball([0, -0.72, 0.1], 0.12, bellDark)
  }))
}

const whitewash = paint('#fffaf0', { shade: '#8a86b4', light: '#ffffff' })
const hinge = paint('#4a4660', { gloss: 0.4 })

// No fence. It is kept shut all the same
const whiteGate: Outfit['wear'] = (k, p) => {
  k.both(() => {
    k.box([0.72, 0.5, 0], [0.11, 0.74, 0.11], 0.03, whitewash)
    k.ball([0.72, 1.32, 0], 0.16, whitewash)
  })
  k.at({ pos: [-0.62, 0, 0.04], rot: [0, -16 + wave(p, 9, 0.2) - p.joy * 40, 0] }, () => {
    for (const x of [0.16, 0.62, 1.08]) k.box([x, 0.56, 0], [0.08, 0.5, 0.04], 0.03, whitewash)
    for (const y of [0.3, 0.82]) k.box([0.62, y, 0.05], [0.6, 0.075, 0.04], 0.02, whitewash)
    for (const y of [0.3, 0.82]) k.ball([0.02, y, 0.08], 0.07, hinge)
  })
}

const signWood = paint('#c08a50', { shade: '#5a2c3c', grain: 0.12, light: '#ffe6b0' }, ([, y]) => (Math.abs(((y * 1.6 + 2) % 1) - 0.5) < 0.05 ? signGrain : null))
const signGrain = paint('#9a6438')
const chain = paint('#e0c07a', { gloss: 0.7, shade: '#5a3a50' })
const paintedSleep = paint('#3a2438')

// The other side says so too
const sleepSign: Outfit['wear'] = (k, p) => {
  const swing = wave(p, 4, 0.2) + p.walk * wave(p, 8)
  k.both(() => count(5).forEach((i) => k.ball([0.92 - i * 0.09, 0.62 - i * 0.18, 0.2 + i * 0.05], [0.075, 0.1, 0.075], chain)))
  k.at({ pos: [0, -0.12, 0.44], rot: [-4, 0, swing] }, () => {
    k.box([0, -0.36, 0], [0.86, 0.42, 0.07], 0.05, signWood)
    for (const [x, y, size] of [[-0.44, -0.42, 0.24], [0.06, -0.36, 0.19], [0.46, -0.28, 0.14]] as const) {
      const [left, right, top, low] = [x - size, x + size, y + size, y - size]
      k.tube([[left, top, 0.1], [right, top, 0.1], [left, low, 0.1], [right, low, 0.1]], 0.055, 0.055, paintedSleep)
    }
  })
}
const count = (n: number) => Array.from({ length: n }, (_, i) => i)

const collarBand = paint('#d63a4a', { shade: '#5a1638' })
const tin = paint('#dfe6f2', { gloss: 0.9, shade: '#5a5f8a', light: '#ffffff' }, ([x, y, z]) => {
  if (z < 0.3) return null
  const [far, turn] = [Math.hypot(x, y), Math.atan2(x, y)]
  if (far > 0.8) return tinRim
  return far < 0.3 + 0.24 * Math.cos(turn * 5) ? tinStamp : null
})
const tinRim = paint('#aab4d0', { gloss: 0.8, shade: '#4a4a78' })
const tinStamp = paint('#4a4f86')

// The old one was licked smooth
const nameTag: Outfit['wear'] = (k, p) => {
  k.ring([0, 0, 0], 1, 0.12, collarBand, [34, 0, 0])
  k.at({ pos: [0.72, -0.42, 0.86], rot: [-8, 34, 0] }, () => k.at({ rot: [wave(p, 4, 0.2), 0, wave(p, 8) + p.walk * wave(p, 12, 0.3)] }, () => {
    k.ring([0, -0.06, 0.08], 0.13, 0.05, tinRim, [90, 0, 0])
    k.ball([0, -0.56, 0.16], [0.5, 0.5, 0.12], tin)
  }))
}

const clipBrass = paint('#eab648', { gloss: 0.8, shade: '#6a3038', light: '#fff6c8' })
const staves = ([x, y]: V3) => {
  const row = (y * 1.7 + 4) % 1
  const beat = (x * 2.6 + Math.floor(y * 1.7 + 4) * 0.37 + 4) % 1
  if (Math.abs(x) > 0.82 || Math.abs(y) > 0.86) return null
  if (Math.hypot((beat - 0.5) * 0.8, (row - 0.45) * 0.9) < 0.2) return noteBlack
  return Math.abs(row - 0.5) < 0.07 ? staveLine : null
}
const sheet = paint('#fffaf0', { shade: '#9a90b8', light: '#ffffff' }, staves)
const staveLine = paint('#b9b4cc')
const noteBlack = paint('#3a2a4a')

// Never once looked at. Asleep, it keeps the light out
const pageOnClip: Outfit['wear'] = (k, p) => {
  if (!p.sleep) k.tube([[0, -0.6, 0.5], [0, -1.24, 1.2], [0, -1.3, 2.1]], 0.07, 0.06, clipBrass)
  const held = p.sleep ? { pos: [0, 1.42, -0.3] as V3, rot: [100, 0, 6] as V3 } : { pos: [0, -1.28, 2.2] as V3, rot: [-14 + wave(p, 3), 0, wave(p, 3, 0.25)] as V3 }
  k.at(held, () => {
    k.box([0, 0.0, 0], [0.34, 0.1, 0.1], 0.04, clipBrass)
    k.box([0, 0.72, 0], [0.62, 0.7, 0.035], 0.02, sheet)
  })
}

export const OUTFITS_SHORES_A: Outfit[] = [
  {
    ids: ['crumbino', 'breadnought'],
    wear: dinnerBell,
    // Rye and Cornflowers
    skin: {
      '#b8692f': '#54403f', '#7d3f24': '#2c2029', '#c97a38': '#66504c', '#f6dca4': '#f2dfc2', '#fff6e6': '#efe3d4', '#e9b678': '#8a6a5a',
      '#7d3a1e': '#4a3436', '#5c2818': '#2a1c26', '#b5682f': '#6e5048', '#6a3228': '#241820', '#c4895a': '#6a5048',
      '#a8431f': '#cbb094', '#e8661f': '#e2cba8', '#ff9430': '#efdcba', '#ffc552': '#faedd2', '#fff0b4': '#ffffff',
      '#f3cf8c': '#e6d2b4', '#f2d9aa': '#7e645c', '#d18f4c': '#3a2a30', '#f0a08a': '#b8746c', '#a0623c': '#2c2029',
      '#fbf8ee': '#3a62ba', '#4f7cc4': '#f4f0e0',
    },
  },
  {
    ids: ['capybarrow'],
    wear: whiteGate,
    // Heather Month
    skin: {
      '#a9713f': '#a04a28', '#c99a62': '#d08a5a', '#6f4430': '#54262a', '#8a5a3a': '#7a3428', '#4a2a34': '#3a1826', '#4a2a30': '#3a1826', '#3a2030': '#2a1020',
      '#6fa544': '#9a5cc4', '#4c7f3a': '#5f3f92', '#93c455': '#e08ae4', '#fff8dc': '#ffc8f0', '#7ab648': '#b06fd0', '#ff9fb8': '#fff2b0',
      '#7a4a34': '#4a3a50', '#3f8f7a': '#e0a03c',
    },
  },
  {
    ids: ['hibernaut'],
    wear: sleepSign,
    // A Winter in the South
    skin: {
      '#3d8088': '#e6cfa6', '#2c5f70': '#c9a47c', '#8fc4b0': '#fff6e0', '#c98a4a': '#ff8a7c',
      '#d9993c': '#62b39a', '#f0bc58': '#a4e0c0', '#a8692e': '#2f7f7a', '#6fb8a0': '#c4f0d0',
      '#9297ae': '#8fa8b0', '#5a5f7a': '#5f7a88', '#7a4634': '#b0705a',
      '#c9683a': '#3f9a90', '#8f4430': '#2c6f74', '#7fae4a': '#4fb87a', '#1d3a52': '#1f5a78',
    },
  },
  {
    ids: ['astrolabrador'],
    wear: nameTag,
    // Broad Daylight
    skin: {
      '#26306f': '#62acf0', '#453d96': '#8cc8fa', '#8154ae': '#b9e0ff', '#dd7fa0': '#f2faff', '#ffc68c': '#ffffff', '#1c2158': '#3f86dc',
      '#fff4c4': '#ffffff', '#8fb4ff': '#d8f0ff', '#e8b04a': '#e9eefa', '#a8702f': '#8f9ec8', '#120e2c': '#2c3a6a',
      '#6f8cf0': '#ff9a4a', '#fff0b8': '#fff0a0', '#a8d8ff': '#ffc45c', '#ff8a5c': '#ffd45c', '#7fe0d8': '#ff9fb0', '#d8a0ff': '#9fe8c0',
    },
  },
  {
    ids: ['dragonflute'],
    wear: pageOnClip,
    // Black Lacquer
    skin: {
      '#ecca74': '#3a2c46', '#b9793a': '#8a2036', '#43203a': '#140c1c', '#6fae48': '#4a3450', '#437f3f': '#2a1c34',
      '#2fbf9c': '#4a3a5c', '#27a88e': '#3e3050', '#9df0b8': '#ffd76a', '#0f2f4a': '#e8b040', '#f0a08a': '#e0506a', '#5a2c44': '#120a20',
    },
  },
]
