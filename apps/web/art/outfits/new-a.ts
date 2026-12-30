import type { V2 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, tint, wave, type Material, type Rig } from '../kit/rig.ts'

const HALF_MOON: V2[] = Array.from({ length: 9 }, (_, i): V2 => [Math.cos((i / 8) * Math.PI) * 0.56, Math.sin((i / 8) * Math.PI) * 0.4])
const peak = (k: Rig, high: number, forward: number, droop: number, material: Material) =>
  k.plate(HALF_MOON, 0.06, material, { pos: [0, high, forward], rot: [90 + droop, 0, 0], round: 0.03 })

const brass = paint('#f0b93e', { gloss: 0.5 })
const leather = paint('#241f38', { gloss: 0.5 })

const postBlue = paint('#2f5fa8', { gloss: 0.1 })
const postRed = paint('#d8433f')
const envelope = paint('#fff6e2')
const seal = paint('#ef4a6f', { gloss: 0.4 })

// Worn between the eyes, with one letter that is still to go
function postmastersCap(k: Rig) {
  k.at({ pos: [0, 0.74, 0.04], rot: [-6, 0, -7] }, () => {
    k.box([0, 0.24, 0], [0.5, 0.24, 0.48], 0.2, postBlue)
    k.ball([0, 0.46, -0.02], [0.5, 0.08, 0.48], postBlue)
    k.ring([0, 0.1, 0], 0.46, 0.085, postRed)
    peak(k, 0.06, 0.36, 14, leather)
    k.ball([0, 0.27, 0.5], [0.13, 0.13, 0.05], brass)
    k.at({ pos: [0.46, 0.4, 0.1], rot: [0, 62, 16] }, () => {
      k.box([0, 0, 0], [0.24, 0.17, 0.03], 0.02, envelope)
      k.ball([0, 0.01, 0.03], [0.06, 0.06, 0.03], seal)
    })
  })
}

const sailWhite = paint('#fbf6ea', { gloss: 0.1 })
const navy = paint('#26315e')

function captainsCap(k: Rig) {
  k.at({ pos: [0, 0.8, 0.02], rot: [-5, 0, 5] }, () => {
    k.ring([0, 0.06, 0], 0.54, 0.11, navy)
    k.ball([0, 0.24, -0.02], [0.72, 0.18, 0.7], sailWhite)
    k.ball([0, 0.34, 0.06], [0.56, 0.16, 0.5], sailWhite)
    peak(k, 0.02, 0.44, 12, leather)
    k.limb([-0.4, 0.09, 0.5], [0.4, 0.09, 0.5], 0.035, 0.035, brass)
    k.limb([0, 0.28, 0.66], [0, 0.14, 0.68], 0.045, 0.045, brass)
    k.ball([0, 0.3, 0.65], 0.07, brass)
    k.tube([[-0.13, 0.2, 0.64], [-0.08, 0.1, 0.68], [0, 0.07, 0.69], [0.08, 0.1, 0.68], [0.13, 0.2, 0.64]], 0.035, 0.035, brass)
  })
}

const copper = paint('#e0804a', { gloss: 0.45 })
const copperRim = paint('#a94f2c', { gloss: 0.4 })
const knob = paint('#6b4030', { gloss: 0.2 })

// Pressed down over whatever is under it
const soupLid: Outfit['wear'] = (k, p) => {
  k.at({ pos: [0, 0.5, 0], rot: [-4, 0, 9 + wave(p, 2, 0.3)] }, () => {
    k.ball([0, 0.04, 0], [0.96, 0.34, 0.96], copper)
    k.ring([0, 0.02, 0], 0.93, 0.09, copperRim)
    k.ball([0, 0.36, 0], [0.16, 0.08, 0.16], copperRim)
    k.ball([0, 0.44, 0], [0.19, 0.1, 0.19], knob)
  })
}

export const OUTFITS_A: Outfit[] = [
  {
    ids: ['cupidkodok'],
    wear: postmastersCap,
    skin: {
      '#8bdc8a': '#9db4f0', '#b9f3d8': '#e3ecff', '#e8f29a': '#ffffff', '#dcf6c4': '#eef0ff', '#c4eebc': '#d5dcfb', '#f7e08a': '#c9b6f5',
      '#27836f': '#27306e', '#6cc79c': '#c7d2ff', '#f07a9b': '#f3cf6b', '#dffaff': '#fff3b8',
      '#d9ad5c': '#dfe6f5', '#a8743a': '#8f9cc4', '#5fae5a': '#7a86d8', '#9ff2ff': '#ffe88f', '#c8fbff': '#fff6cf',
      '#e2fff2': '#cdd8ff', '#86d3c8': '#2f3a86', '#24543f': '#2c2a5c',
    },
  },
  {
    ids: ['tboy', 'buoyant'],
    wear: captainsCap,
    skin: {
      '#d8432f': '#f6bd32', '#f7ecd6': '#f4fbf8', '#2c3a66': '#12675f', '#e3d3bd': '#f4fbf8', '#3f8f80': '#1f8f88', '#b0532f': '#f6bd32',
      '#51618c': '#1f8f88', '#3b4a7a': '#176e6a', '#eab13a': '#dfe8ee', '#efe0cc': '#f6bd32', '#f28a6a': '#f08c5a', '#3f79c4': '#17907f',
      '#ffe06a': '#c9fff0', '#ffb52e': '#62e6cf', '#fff2b0': '#dcfff6',
    },
  },
  {
    ids: ['nyaminyut', 'nyumbra', 'nyamelody'],
    wear: soupLid,
    skin: {
      '#f2d9d4': '#39406f', '#b286c2': '#1f2347', '#dfbad2': '#2c3260', '#bf9fdc': '#d98b3a', '#5b48c2': '#d8433f', '#5fe3d2': '#ffc24a', '#4fe0d0': '#ffae35', '#eafffb': '#fff3c4',
      '#4a3a94': '#2b3058', '#3a2c7a': '#1f2347', '#2c2160': '#171a38', '#c3a6ff': '#f4e3c2', '#f5bd4a': '#d8433f', '#fff0b8': '#ffd27a', '#8f7ff0': '#8ed46a',
      '#fdeadf': '#39406f', '#ff9dbd': '#f59a3c', '#fbb9cb': '#ffd58a', '#e0598f': '#d9622b', '#fff0e2': '#fff6dc', '#d9608f': '#c9571f', '#f3bb45': '#d8433f', '#c08428': '#9a2b33',
      '#a0602c': '#ffd27a', '#ff9db0': '#f08c5a',
      [tint('#f2d9d4', '#4fe0d0', 0.5)]: '#8f6a55', [tint('#4a3a94', '#4fe0d0', 0.5)]: '#8a6248',
    },
  },
]
