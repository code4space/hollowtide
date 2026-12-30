import type { V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, wave, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2

const pinBead = paint('#e2343f', { gloss: 0.7 })
export const bead = (k: Rig, at: V3, size: number) => k.ball(at, size, pinBead)

const sockBlue = paint('#3f6fc0', { grain: 0.1 })
const sockCream = paint('#fff0cf', { grain: 0.1 })
const darned = paint('#ff7d4d', { grain: 0.1 }, ([x, y]) => (Math.abs(Math.sin(x * 9)) < 0.3 || Math.abs(Math.sin(y * 9)) < 0.3 ? darnThread : null))
const darnThread = paint('#c8502c')

// Which way is down, however the head is turned
function hanging(k: Rig, from: V3, wanted: number): { to: V3; long: number } {
  const m = k.head!
  const scale = Math.hypot(m[4]!, m[5]!, m[6]!)
  const height = m[4]! * from[0] + m[5]! * from[1] + m[6]! * from[2] + m[7]!
  return { to: [-m[4]! / scale, -m[5]! / scale, -m[6]! / scale], long: Math.max(0.2, Math.min(wanted, (height - 0.34) / scale)) }
}

function oddSockScarf(k: Rig, p: Pose) {
  const COUNT = 16
  const round = (i: number): V3 => [Math.sin((i / COUNT) * TAU) * 0.94, -0.62, Math.cos((i / COUNT) * TAU) * 0.94]
  for (let i = 0; i < COUNT; i++) k.limb(round(i), round(i + 1), 0.21, 0.21, i % 4 < 2 ? sockBlue : sockCream)
  const knot: V3 = [0.86, -0.58, 0.56]
  k.ball(knot, 0.27, sockBlue)
  const end = (wanted: number, aside: number, delay: number) => {
    const { to, long } = hanging(k, knot, wanted)
    const swing = wave(p, 0.08, delay) + aside
    return (t: number): V3 => [knot[0] + 0.08 + to[0] * long * t + swing * t, knot[1] + to[1] * long * t, knot[2] + to[2] * long * t + aside * t]
  }
  const toe = end(1.25, 0.16, 0)
  for (let i = 0; i < 5; i++) k.limb(toe(i / 5), toe((i + 1) / 5), 0.18, 0.2, i % 2 ? sockCream : sockBlue)
  k.ball(toe(1), [0.22, 0.22, 0.2], sockCream)
  const heel = end(0.72, -0.3, 0.2)
  k.limb(heel(0), heel(0.9), 0.18, 0.2, sockCream)
  k.ball([0.2, -0.62, 1.0], [0.3, 0.27, 0.22], darned)
}

const foldedPaper = paint('#fff8e6', { grain: 0.06 }, ([x]) => (Math.abs(Math.sin(Math.abs(x) * 5.2)) < 0.12 ? paperCrease : null))
const paperCrease = paint('#d8cbb0')
const crayonRed = paint('#ef4f52')
const crayonBlue = paint('#3f8fe0')

function paperCrown(k: Rig) {
  const POINTS = 9
  for (let i = 0; i < POINTS; i++) k.at({ rot: [0, (i / POINTS) * 360 + 14, 0] }, () => {
    k.plate([[-0.42, 0], [0.42, 0], [0.4, 0.42], [0, 0.98], [-0.4, 0.42]], 0.06, foldedPaper, { pos: [0, 1.04, 0.98], rot: [8, 0, 0] })
    k.ball([0, 1.36, 1.1], [0.15, 0.15, 0.06], i % 2 ? crayonBlue : crayonRed)
  })
}

const brass = paint('#e2a93b', { gloss: 0.7 })
const brassPale = paint('#fff3c4', { glow: true })
const priceTag = paint('#fff6e0', {}, ([x, y]) => (Math.abs(y + 0.32) < 0.05 || Math.abs(y + 0.52) < 0.05 ? (Math.abs(x) < 0.14 ? priceInk : null) : null))
const priceInk = paint('#b8433f')

// The price is still on it
function brassMonocle(k: Rig, p: Pose) {
  k.at({ pos: [0.56, 0.08, 0.84], rot: [0, 32, 0] }, () => {
    k.ring([0, 0, 0.12], 0.46, 0.12, brass, [90, 0, 0])
    k.ball([-0.2, 0.26, 0.22], 0.09, brassPale)
  })
  const swing = wave(p, 0.05)
  const tag: V3 = [1.3, -0.56, -0.16]
  k.tube([[0.94, -0.16, 0.72], [1.2 + swing, -0.66, 0.5], tag, [0.98, -0.3, -0.6], [0.5, -0.1, -0.92]], 0.065, 0.065, brass)
  k.plate([[0, 0.02], [0.23, -0.16], [0.23, -0.74], [-0.23, -0.74], [-0.23, -0.16]], 0.05, priceTag, { pos: tag, rot: [swing * 60, 88, swing * 80] })
}

export const BLOOM_OUTFITS: Outfit[] = [
  {
    ids: ['thimbloom', 'brambloom', 'hedgerow', 'briarmour'],
    wear: oddSockScarf,
    skin: {
      '#7fa04a': '#e4e9f3', '#e6d79a': '#f4f7fc', '#67863f': '#6d92de', '#f4dfbd': '#fff6e0', '#a8705a': '#e8d0a8', '#d9559b': '#6d92de', '#ee8cba': '#adc5f4', '#f8cfde': '#fff6e0', '#8c2f6e': '#e2343f',
      '#6fae4a': '#3d60b4', '#a04c62': '#3d60b4', '#f08fbd': '#fff6e0', '#ffd45e': '#ff5a5f', '#4a2a68': '#e2343f',
      '#8dbb4c': '#b4caf6', '#37602f': '#3d60b4', '#558a3c': '#6d92de', '#7bac48': '#e4e9f3', '#c9a877': '#efdfbe', '#f0dcb8': '#fff6e0', '#a82a58': '#e2343f', '#ef6f8f': '#fff6e0',
      '#3d3354': '#6d92de', '#5f5382': '#fff0cf', '#1d1630': '#3d60b4', '#352b4a': '#4a6cba', '#463c60': '#5a80d0', '#93415a': '#fff0cf', '#443a5c': '#e4e9f3', '#f0dcb0': '#f4f7fc', '#8b3fd6': '#e2343f', '#5f9a4a': '#3d60b4',
    },
  },
  {
    ids: ['sporrow', 'toadstork'],
    wear: brassMonocle,
    skin: {
      '#d8432f': '#5230a8', '#a92e56': '#43279a', '#f3dfc4': '#8b7be0', '#c79a86': '#34287c',
      '#a87348': '#33449a', '#6a4334': '#1c2560', '#f0dcc0': '#a9a3ee', '#e8983a': '#f2c05a',
      '#efe3d2': '#3a4ca6', '#7c2f5c': '#1c2560', '#5b3a5e': '#7a5fd0', '#e7b04a': '#cfc6ff',
    },
  },
  {
    ids: ['mangrave'],
    wear: paperCrown,
    skin: {
      '#4a3048': '#1c1e28', '#80606a': '#3d404e', '#a07f80': '#5b6072', '#574a63': '#2b2d3a', '#d9cfae': '#aeb9c6',
      '#6fa868': '#ffffff', '#1f4a4c': '#8593ab', '#3b7a5c': '#cdd8e6', '#8fae62': '#b5c4d8', '#3a3148': '#23252f', '#ffc14a': '#a4e2ff',
      '#b0793a': '#4a7cb0', '#c3d6dc': '#3b4a7c',
    },
  },
]
