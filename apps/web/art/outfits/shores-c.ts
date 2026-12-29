import type { V2, V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { around } from '../kit/poses.ts'
import { paint, smooth, wave, type Pose, type Rig } from '../kit/rig.ts'

const coral = paint('#ff7a5c', { grain: 0.12, shade: '#7a2458' })
const coralDeep = paint('#dc5548', { grain: 0.12, shade: '#5c1a50' })
const band = paint('#fff1dc', { gloss: 0.3 })

// For an animal without any ears
const earmuffs = (k: Rig) => {
  const over = [-90, -60, -30, 0, 30, 60, 90].map((angle): V3 => {
    const turn = (angle * Math.PI) / 180
    return [Math.sin(turn) * 1.1, Math.cos(turn) * 1.16, -0.05]
  })
  k.tube(over, 0.075, 0.075, band)
  k.both(() => {
    k.soft(0.05, () => {
      k.ball([1.1, -0.04, 0], [0.24, 0.4, 0.46], coral)
      around(7, (angle) => k.at({ pos: [1.16, -0.04, 0], rot: [angle, 0, 0] }, () => k.ball([0, 0.27, 0], [0.19, 0.15, 0.18], coral)))
    })
    k.ball([1.34, -0.04, 0], [0.1, 0.19, 0.22], coralDeep)
  })
}

const rollers = ['#ff7fae', '#ffd35c', '#6fd0b4'].map((color) => paint(color, { shade: '#5c2f86' }))
const rollerRim = paint('#fff6ea', { shade: '#6f5fa8' })
const hollow = paint('#6a3f7c')

// Taken out for visitors, never for a fight
const threeCurlers = (k: Rig, p: Pose) => {
  for (const [i, x] of [-0.7, 0, 0.7].entries()) {
    const aside = Math.abs(x)
    k.at({ pos: [x, 0.42 - aside * 0.24, 1.04 - aside * 0.42], rot: [wave(p, 2, i * 0.2), x * 52, 90 - x * 50] }, () => {
      k.limb([0, -0.12, 0], [0, 0.12, 0], 0.24, 0.24, rollers[i]!)
      for (const y of [-0.3, 0.3]) {
        k.ring([0, y, 0], 0.18, 0.065, rollerRim)
        k.ball([0, y, 0], [0.16, 0.05, 0.16], hollow)
      }
    })
  }
}

const dot = paint('#fffaf0', { gloss: 0.4 })
const capFoil = paint('#7fd6e8', { gloss: 0.7, shade: '#2f4fa0' }, ([x, y, z]) => {
  const row = y * 3.2 + 9
  const column = (Math.atan2(x, z) / Math.PI) * 5 + Math.floor(row) * 0.5 + 9
  return Math.hypot((column % 1) - 0.5, (row % 1) - 0.5) < 0.28 ? dot : null
})
const frill = paint('#ff9fc0', { gloss: 0.3, shade: '#7a3f98' })

// A water bird that would rather keep its hair dry
const showerCap = (k: Rig, p: Pose) => k.at({ pos: [0, 0.36, -0.08], rot: [-16, 0, wave(p, 2, 0.1)] }, () => {
  k.ball([0, 0.14, 0], [1.04, 0.84 + wave(p, 0.03), 1.04], capFoil)
  around(14, (angle, i) => k.at({ rot: [0, angle, 0] }, () => k.ball([0, 0.02 + (i % 2) * 0.07, 1.03], [0.27, 0.13, 0.13], frill)))
})

const rope = paint('#fff3d6')
const peg = paint('#e0a860', { shade: '#7a3f4a' })
const SOCK: V2[] = smooth([[-0.13, 0], [0.13, 0], [0.13, -0.34], [0.36, -0.46], [0.36, -0.64], [0.06, -0.64], [-0.13, -0.5]], 2)
const washing = ([['#ff7d8c', '#fff6e4'], ['#5fc4b4', '#ffe08a']] as const).map(([color, stripe]) => {
  const striped = paint(stripe)
  return paint(color, { grain: 0.06 }, ([, y]) => ((y > -0.3 && y < -0.16) || y > -0.06 ? striped : null))
})

// Dry within the minute, and never a pair
const washingLine = (k: Rig, p: Pose) => {
  const sag = (x: number) => 1.86 - (1 - (x / 0.78) ** 2) * 0.24
  k.tube([-0.78, -0.4, 0, 0.4, 0.78].map((x): V3 => [x, sag(x), -0.24]), 0.045, 0.045, rope)
  for (const [i, x] of [-0.34, 0.32].entries()) {
    k.at({ pos: [x, sag(x) - 0.02, -0.16], rot: [0, 20, wave(p, 9, i * 0.17)], scale: 1.16 }, () => k.plate(SOCK, 0.1, washing[i]!, { round: 0.04 }))
    k.box([x, sag(x) + 0.03, -0.1], [0.05, 0.12, 0.05], 0.02, peg)
  }
}

export const OUTFITS_SHORES_C: Outfit[] = [
  {
    // Ice Lolly
    ids: ['aspicle', 'cobrrra'],
    wear: earmuffs,
    skin: {
      '#7cc7dc': '#f79ab0', '#4f93bd': '#dd6688', '#e9f7ee': '#fff3d8', '#2f5fd0': '#d8285c', '#c8f26a': '#fff3d8', '#f28fae': '#ff6f7c',
      '#a63c82': '#4fc0a6', '#7d2a68': '#2f9a8a', '#f0b43c': '#ff6a7c', '#fbeed8': '#fff8ea',
      '#8a3a86': '#7ccfa8', '#6a2a72': '#4aa58c', '#2b1650': '#5c2c26', '#fdf3e6': '#fff8f0', '#d9c0c6': '#ffd3dd', '#96d4e4': '#ffb7c6', '#5b9fc6': '#ffe3b4',
    },
  },
  {
    // Patchwork
    ids: ['chinchillow', 'eiderdowager'],
    wear: threeCurlers,
    skin: {
      '#b9b2d9': '#f1dab4', '#8f86bd': '#cf9468', '#fbf4f0': '#fffaf0', '#d9cfe8': '#e8c49a', '#256a80': '#c94f43', '#3a8a9c': '#e88a4a', '#1b4a66': '#8a2f46',
      '#f0b94a': '#4f86cc', '#8a5530': '#24407c', '#f2a9bd': '#9fcf9a', '#e0708f': '#a8506a',
    },
  },
  {
    // Wind-Up Tin
    ids: ['waddlet', 'mallardroit'],
    wear: showerCap,
    skin: {
      '#ffd552': '#48bdb6', '#9a6238': '#d2403f', '#f08a3c': '#f7cf55', '#b8562e': '#c98f2e', '#f28b3a': '#b9c0d8', '#e23d42': '#f4c24a', '#3f73d6': '#7a4fb0', '#fff1dc': '#fff6e0',
      '#1f8a62': '#d2403f', '#94503a': '#f3e7c8', '#d5cec8': '#48bdb6', '#a59a98': '#2f7fb4', '#4668e0': '#f4c24a', '#f5cb45': '#f7cf55', '#cf2f4c': '#7a4fb0', '#5fc3ea': '#c3c9de', '#2f2a44': '#2b3a70',
    },
  },
  {
    // Firefly Jar
    ids: ['jouley', 'wombattery'],
    wear: washingLine,
    skin: {
      '#94708a': '#5c7cb8', '#6d4c70': '#3d5590', '#f4cfae': '#f1e6c8', '#4a2850': '#1f2750', '#f4bc3e': '#a8714a', '#b9782e': '#6f4636', '#ffec5c': '#e4ff7a',
      '#3a2c54': '#4f9a5a', '#1f8f93': '#cf4f58', '#3b2350': '#1f2750', '#a9a6cf': '#8f9a8c', '#f0a05a': '#7fc46a',
    },
  },
]
