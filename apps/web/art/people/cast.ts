import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, type Creature, type EyeStyle, type Material, type Rig } from '../kit/rig.ts'

interface Skull { at: V3; r: V3 }
interface Gaze { x: number; y: number; size: V2; iris: string; style?: EyeStyle; look?: V2; tilt?: number }

// Point on the front of a skull, x and y from its centre
const on = ({ at, r }: Skull, x: number, y: number, lift = 0): V3 => [at[0] + x, at[1] + y, at[2] + r[2] * Math.sqrt(Math.max(0, 1 - (x / r[0]) ** 2 - (y / r[1]) ** 2)) + lift]

const gaze = (k: Rig, skull: Skull, { x, y, size, iris, style = 'round', look = [0, 0], tilt = 0 }: Gaze) =>
  k.both(() => k.eye(on(skull, x, y, 0.02), [0.22, 0, 1], size, { style, iris, look, tilt }))
const brow = (k: Rig, skull: Skull, from: V2, to: V2, width: number, hair: Material) => k.limb(on(skull, ...from, 0.02), on(skull, ...to, 0.01), width, width * 0.7, hair)
const mouth = (k: Rig, skull: Skull, points: V2[], color: string, width = 1, lift = 0.05) => k.line(points.map(([x, y]) => on(skull, x, y, lift)), color, [0, 0, 1], width)

const coatOf = (k: Rig, wide: number, coat: Material, rise = 0.42) => k.soft(0.16, () => {
  k.box([0, 0.2, 0], [wide * 0.86, 0.2, 0.34], 0.08, coat)
  k.both(() => k.ball([wide * 0.68, rise, -0.02], [wide * 0.36, 0.24, 0.3], coat))
  k.limb([0, 0.3, 0], [0, rise + 0.18, 0], 0.34, 0.24, coat)
})
// Turns a bust to the reader, a little up
const bust = (id: string, sculpt: (k: Rig) => void): Creature => ({ id, size: 1, head: { at: [0, 1.3, 0], r: 0.75 }, build: (k) => k.at({ rot: [-7, 14, 0] }, () => sculpt(k)) })

const brass = paint('#d9a441', { gloss: 0.45 })
const paper = paint('#f3e6c4')
const foam = paint('#d5ecef')
const inkBlue = paint('#26346e')
const seaIris = '#2f9f92'

const umber = paint('#b9774e')
const umberWarm = paint('#c9785a')
const raven = paint('#2f2b4a', { gloss: 0.15 })
const teal = paint('#2f8a86', {}, ([x]) => (Math.abs(x) < 0.05 ? tealDark : null))
const tealDark = paint('#1f5f68')
const mustard = paint('#eeb342')
const chart = paint('#f3e6c4', {}, ([x, y, z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 2 + y * 9)) < 0.16 ? inkBlue : null))

// Juno Sable: sharp bob, brass dividers for a hairpin, ink to the knuckles
const juno = bust('juno', (k) => {
  const skull: Skull = { at: [0, 1.3, 0.02], r: [0.47, 0.48, 0.47] }
  k.limb([-0.5, 0.3, -0.34], [-0.86, 1.42, -0.36], 0.15, 0.15, chart)
  k.limb([0, 0.4, 0], [0, 0.95, 0.02], 0.16, 0.15, umber)
  coatOf(k, 0.76, teal)
  k.ring([0, 0.68, 0.02], 0.25, 0.11, mustard, [8, 0, 0])
  k.plate(smooth([[-0.1, 0], [-0.17, -0.34], [0.03, -0.46], [0.13, -0.05]]), 0.08, mustard, { pos: [-0.12, 0.62, 0.36], rot: [-6, 0, 0] })
  k.ball([0, 1.44, -0.12], [0.56, 0.5, 0.48], raven)
  k.soft(0.12, () => {
    k.ball(skull.at, skull.r, umber)
    k.ball([0, 1.02, 0.16], [0.24, 0.2, 0.25], umber)
  })
  k.both(() => k.tube([[0.44, 1.5, 0.08], [0.52, 1.2, 0.12], [0.44, 0.92, 0.24]], 0.17, 0.05, raven))
  k.soft(0.08, () => {
    k.tube([[0.16, 1.82, 0.12], [-0.16, 1.76, 0.38], [-0.44, 1.5, 0.36]], 0.17, 0.07, raven)
    k.tube([[0.16, 1.82, 0.12], [0.36, 1.7, 0.32], [0.48, 1.48, 0.26]], 0.15, 0.06, raven)
    k.tube([[0.12, 1.8, 0.2], [0.04, 1.72, 0.42], [-0.16, 1.56, 0.5]], 0.11, 0.04, raven)
  })
  k.ball([0.12, 1.92, -0.22], [0.23, 0.2, 0.22], raven)
  k.limb([-0.16, 1.8, -0.12], [0.5, 2.2, -0.14], 0.03, 0.035, brass)
  k.limb([-0.06, 1.96, -0.1], [0.5, 2.2, -0.12], 0.03, 0.035, brass)
  k.ball([0.52, 2.22, -0.12], 0.07, brass)
  gaze(k, skull, { x: 0.19, y: -0.02, size: [0.105, 0.135], iris: seaIris, look: [0.2, 0] })
  brow(k, skull, [-0.3, 0.17], [-0.1, 0.15], 0.032, raven)
  brow(k, skull, [0.1, 0.18], [0.3, 0.25], 0.032, raven)
  k.ball(on(skull, 0, -0.14), [0.055, 0.05, 0.07], umberWarm)
  mouth(k, skull, [[-0.08, -0.29], [0.03, -0.31], [0.11, -0.28], [0.15, -0.23]], '#5a2a33')
  k.ball(on(skull, 0.3, -0.2, -0.015), [0.06, 0.035, 0.03], inkBlue)
  k.limb([0.8, 0.16, 0.34], [0.62, 0.42, 0.56], 0.17, 0.13, teal)
  k.ring([0.6, 0.46, 0.58], 0.11, 0.05, mustard, [40, 0, 30])
  k.ball([0.55, 0.62, 0.64], [0.15, 0.16, 0.11], umber)
  for (const [x, y] of [[0.36, 0.74], [0.42, 0.88], [0.54, 0.94], [0.66, 0.9]] as const) k.tube([[0.55 + (x - 0.52) * 0.6, 0.7, 0.68], [x, y - 0.04, 0.76], [x - 0.06, y, 0.86]], 0.055, 0.05, inkBlue)
  k.limb([0.3, 0.62, 0.9], [0.8, 1.24, 0.66], 0.026, 0.02, paper)
  k.plate(smooth([[0, 0], [0.13, 0.2], [0.11, 0.52], [-0.04, 0.6], [-0.09, 0.24]]), 0.03, paper, { pos: [0.66, 1.02, 0.72], rot: [0, 0, -30] })
})

const tan = paint('#d2976b', { grain: 0.05 })
const tanWarm = paint('#c9714f')
const salt = paint('#b9b2ac', { grain: 0.1 })
const navy = paint('#3d5580', {}, ([x, y]) => (Math.abs(x) < 0.03 ? navyDark : y < -2 ? navyDark : null))
const navyDark = paint('#2a3a5e')
const wool = paint('#6b5a4a', { grain: 0.16 })
const patchRed = paint('#b5564a', {}, ([x, y]) => (Math.abs(Math.sin(x * 5)) < 0.25 || Math.abs(Math.sin(y * 5)) < 0.25 ? mustard : null))
const patchSage = paint('#8fa37a', {}, ([x, y]) => (Math.max(Math.abs(x), Math.abs(y)) > 0.8 && Math.sin((x + y) * 14) > 0 ? foam : null))
const patchOchre = paint('#d9a45a')
const oar = paint('#b98a58', { grain: 0.06 })

// Perrin: long weathered face, flat cap and a coat that is mostly patches
const perrin = bust('perrin', (k) => {
  const skull: Skull = { at: [0, 1.32, 0.02], r: [0.4, 0.5, 0.43] }
  k.limb([0.62, 0.1, -0.42], [0.92, 1.5, -0.42], 0.055, 0.055, oar)
  k.box([0.98, 1.72, -0.42], [0.15, 0.3, 0.05], 0.05, oar, [0, 0, -12])
  k.limb([0, 0.4, 0], [0, 0.95, 0.02], 0.17, 0.17, tan)
  coatOf(k, 0.88, navy)
  k.both(() => k.plate(smooth([[0.02, 0.1], [0.24, 0.32], [0.34, 0.1], [0.18, -0.16], [0.04, -0.3]]), 0.09, navyDark, { pos: [0.04, 0.5, 0.32], rot: [-14, 14, 0] }))
  k.box([0.54, 0.34, 0.33], [0.18, 0.17, 0.05], 0.03, patchRed, [-14, 16, 10])
  k.box([-0.5, 0.2, 0.36], [0.19, 0.15, 0.05], 0.03, patchSage, [0, -4, -8])
  k.box([-0.58, 0.56, 0.24], [0.13, 0.11, 0.05], 0.03, patchOchre, [-40, -18, 12])
  k.box([0.2, 0.12, 0.36], [0.12, 0.09, 0.04], 0.03, patchOchre, [0, 0, -6])
  k.soft(0.12, () => {
    k.ball(skull.at, skull.r, tan)
    k.ball([0, 0.98, 0.12], [0.29, 0.26, 0.3], tan)
  })
  k.both(() => {
    k.ball([0.42, 1.28, -0.02], [0.08, 0.14, 0.1], tanWarm)
    k.limb([0.37, 1.5, 0.02], [0.39, 1.16, 0.08], 0.1, 0.05, salt)
  })
  k.soft(0.08, () => k.both(() => k.tube([[0, 1.06, 0.5], [0.14, 1.04, 0.47], [0.27, 0.92, 0.38]], 0.075, 0.035, salt)))
  k.ball([0, 0.76, 0.32], [0.11, 0.08, 0.1], salt)
  k.ball([0, 1.7, -0.04], [0.52, 0.2, 0.52], wool, [8, 0, 4])
  k.ball([0, 1.6, 0.36], [0.36, 0.07, 0.24], wool, [14, 0, 0])
  k.ball([0, 1.9, -0.06], [0.05, 0.04, 0.05], wool)
  gaze(k, skull, { x: 0.16, y: 0.02, size: [0.095, 0.105], iris: '#5f7f9f', style: 'sleepy', look: [0.5, -0.2] })
  brow(k, skull, [-0.27, 0.13], [-0.08, 0.13], 0.04, salt)
  brow(k, skull, [0.08, 0.15], [0.28, 0.2], 0.04, salt)
  k.ball([0, 1.2, 0.5], [0.085, 0.1, 0.11], tanWarm)
  mouth(k, { at: [0, 0.98, 0.12], r: [0.29, 0.26, 0.3] }, [[-0.05, -0.04], [0.08, -0.03], [0.15, 0.02]], '#5a2a33')
  k.limb([0.12, 0.95, 0.4], [0.42, 0.86, 0.72], 0.018, 0.014, patchSage)
  k.ball([0.44, 0.86, 0.74], [0.05, 0.07, 0.05], patchSage)
})

const olive = paint('#dcae86', { grain: 0.04 })
const oliveWarm = paint('#cf8468')
const silver = paint('#dcdce6', { gloss: 0.15 }, ([x, y, z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 5 + y * 3)) < 0.22 ? pewter : null))
const pewter = paint('#a9abc0')
const braid = paint('#dcdce6', {}, ([x, y]) => (Math.abs(((y * 2 + Math.abs(x) * 0.6 + 9) % 1) - 0.5) < 0.14 ? pewter : null))
const sea = paint('#3f7aa6')
const shawl = paint('#3f7aa6', {}, ([x, y]) => (Math.abs(((y * 1.7 + 9) % 1) - 0.5) < 0.12 ? foam : Math.abs(((y * 1.7 + Math.abs((x * 3 + 9) % 1 - 0.5) + 9.3) % 1) - 0.5) < 0.07 ? foam : null))
const rope = paint('#d8bd8a', {}, ([x, y, z]) => (Math.abs(((Math.atan2(x, z) / 3.1416 + y * 3 + 9) % 1) - 0.5) < 0.16 ? ropeDark : null))
const ropeDark = paint('#9c7a4c')
const sally = paint('#d9534f', {}, ([x, y, z]) => (((Math.atan2(x, z) / 6.2832 + y * 2 + 9) % 1) < 0.5 ? foam : null))

// Isolde Brack: iron jaw, braided crown, one hand always on the bell rope
const isolde = bust('isolde', (k) => {
  const skull: Skull = { at: [0, 1.28, 0.02], r: [0.47, 0.46, 0.44] }
  k.limb([0, 0.4, 0], [0, 0.95, 0.02], 0.18, 0.18, olive)
  coatOf(k, 0.92, sea, 0.46)
  k.both(() => k.plate(smooth([[0, 0.16], [0.36, 0.3], [0.5, 0], [0.26, -0.3], [0, -0.42]]), 0.1, shawl, { pos: [0, 0.46, 0.33], rot: [-12, 10, 0] }))
  k.ball([0, 0.52, 0.45], [0.09, 0.1, 0.06], brass)
  k.ball([0, 1.44, -0.12], [0.52, 0.48, 0.46], silver)
  k.soft(0.12, () => {
    k.ball(skull.at, skull.r, olive)
    k.both(() => k.ball([0.2, 0.98, 0.12], [0.2, 0.18, 0.22], olive))
    k.ball([0, 0.94, 0.2], [0.18, 0.15, 0.2], olive)
  })
  k.soft(0.06, () => k.both(() => k.tube([[0.02, 1.78, 0.28], [0.28, 1.68, 0.3], [0.48, 1.42, 0.14]], 0.13, 0.09, silver)))
  k.tube([[-0.42, 1.78, -0.06], [-0.24, 1.98, 0.04], [0, 2.04, 0.08], [0.24, 1.98, 0.04], [0.42, 1.78, -0.06]], 0.13, 0.13, braid)
  k.ball([0, 1.96, -0.2], [0.26, 0.22, 0.24], silver)
  k.both(() => {
    k.ball([0.48, 1.24, 0], [0.07, 0.12, 0.09], oliveWarm)
    k.cone([0.5, 0.96, 0.06], [0.5, 1.12, 0.05], 0.075, brass)
    k.ball([0.5, 0.92, 0.06], 0.035, ropeDark)
    k.line([on(skull, 0.3, -0.1, 0.04), on(skull, 0.36, -0.13, 0.04)], '#a8694f')
    k.line([on(skull, 0.14, -0.2, 0.05), on(skull, 0.2, -0.3, 0.06)], '#a8694f')
  })
  gaze(k, skull, { x: 0.185, y: 0.02, size: [0.1, 0.11], iris: '#4f7fa8', style: 'calm', tilt: -8 })
  brow(k, skull, [-0.32, 0.14], [-0.08, 0.13], 0.042, pewter)
  brow(k, skull, [0.08, 0.13], [0.32, 0.14], 0.042, pewter)
  k.ball([0, 1.18, 0.5], [0.075, 0.085, 0.09], oliveWarm)
  mouth(k, skull, [[-0.11, -0.33], [0, -0.3], [0.11, -0.33]], '#6b3038')
  k.limb([0.82, 0.62, 0.42], [0.84, 1.22, 0.36], 0.115, 0.115, sally)
  k.limb([0.84, 1.28, 0.36], [0.85, 2.1, 0.34], 0.05, 0.05, rope)
  k.limb([0.8, 0.02, 0.42], [0.82, 0.55, 0.42], 0.05, 0.05, rope)
  k.limb([0.72, 0.26, 0.16], [0.74, 0.56, 0.38], 0.17, 0.12, sea)
  k.ball([0.76, 0.72, 0.46], [0.13, 0.13, 0.12], olive)
  for (const y of [0.64, 0.72, 0.8]) k.limb([0.68, y, 0.54], [0.92, y + 0.02, 0.54], 0.045, 0.04, olive)
})

const fair = paint('#f2cbb0')
const fairWarm = paint('#e8a78c')
const tired = paint('#c593a8')
const mossCloth = paint('#5f7d5a', { grain: 0.05 })
const mossDark = paint('#34483f')
const lining = paint('#e6b452')
const copper = paint('#b9613c', { gloss: 0.15 })
const lampGlow = paint('#ffe08a', { glow: true })
const ironwork = paint('#4a4560', { gloss: 0.3 })

// Nettie Sallow: lamplighter's hood, copper curls, eyes that have not closed for days
const nettie = bust('nettie', (k) => {
  const skull: Skull = { at: [0, 1.24, 0.06], r: [0.45, 0.45, 0.43] }
  k.limb([0, 0.4, 0], [0, 0.9, 0.02], 0.15, 0.15, fair)
  coatOf(k, 0.78, mossCloth)
  k.soft(0.1, () => {
    k.ball([0, 0.62, 0.04], [0.5, 0.2, 0.42], mossCloth)
    k.both(() => k.limb([0.3, 0.56, 0.26], [0.1, 0.36, 0.4], 0.14, 0.1, mossCloth))
  })
  k.soft(0.18, () => {
    k.ball([0, 1.34, -0.14], [0.62, 0.62, 0.5], mossCloth)
    k.tube([[0, 1.76, -0.12], [0.04, 2.02, -0.3], [0.2, 2.1, -0.56]], 0.3, 0.07, mossCloth)
  })
  k.ball([0, 1.27, 0.06], [0.52, 0.53, 0.36], mossDark)
  k.ring([0, 1.28, 0.24], 0.54, 0.075, lining, [96, 0, 0])
  k.soft(0.1, () => {
    k.ball(skull.at, skull.r, fair)
    k.ball([0, 0.94, 0.2], [0.19, 0.15, 0.2], fair)
  })
  k.soft(0.05, () => {
    k.tube([[0.08, 1.7, 0.36], [-0.2, 1.62, 0.44], [-0.4, 1.4, 0.36], [-0.46, 1.1, 0.34], [-0.38, 0.9, 0.42], [-0.46, 0.74, 0.44]], 0.1, 0.05, copper)
    k.tube([[0.04, 1.7, 0.36], [0.24, 1.6, 0.44], [0.42, 1.36, 0.36]], 0.09, 0.05, copper)
    k.tube([[0.42, 1.36, 0.36], [0.46, 1.08, 0.36], [0.38, 0.92, 0.44]], 0.06, 0.035, copper)
  })
  k.both(() => k.ball(on(skull, 0.185, -0.12, -0.035), [0.13, 0.055, 0.05], tired))
  gaze(k, skull, { x: 0.19, y: 0.03, size: [0.125, 0.16], iris: '#7f8f4a', style: 'sleepy', look: [0.2, -0.3], tilt: -12 })
  brow(k, skull, [-0.3, 0.2], [-0.1, 0.27], 0.026, copper)
  brow(k, skull, [0.1, 0.27], [0.3, 0.2], 0.026, copper)
  k.ball(on(skull, 0, -0.12), [0.05, 0.05, 0.07], fairWarm)
  for (const [x, y] of [[-0.3, -0.18], [-0.22, -0.22], [0.24, -0.21], [0.32, -0.17]] as const) k.line([on(skull, x, y, 0.04)], '#c98468')
  mouth(k, skull, [[-0.07, -0.27], [0, -0.29], [0.07, -0.27]], '#8a4048')
  k.tube([[0.86, 0.0, 0.3], [0.88, 1.3, 0.3], [0.86, 1.62, 0.3], [0.74, 1.74, 0.34]], 0.045, 0.04, ironwork)
  k.at({ pos: [0.78, 1.32, 0.46] }, () => {
    k.limb([0, 0.38, -0.1], [0, 0.24, 0], 0.025, 0.025, brass)
    k.cone([0, 0.12, 0], [0, 0.32, 0], 0.18, brass)
    k.box([0, -0.04, 0], [0.13, 0.16, 0.13], 0.04, lampGlow)
    k.both(() => k.limb([0.14, 0.1, 0.14], [0.14, -0.18, 0.14], 0.022, 0.022, brass))
    k.box([0, -0.22, 0], [0.18, 0.04, 0.18], 0.03, brass)
  })
  k.limb([0.66, 0.24, 0.2], [0.78, 0.5, 0.36], 0.16, 0.13, mossCloth)
  k.ball([0.82, 0.68, 0.4], [0.12, 0.13, 0.11], fair)
  for (const y of [0.62, 0.7, 0.78]) k.limb([0.76, y, 0.47], [0.96, y + 0.02, 0.44], 0.042, 0.036, fair)
})

const walnut = paint('#8d5a3c', { grain: 0.03 })
const walnutWarm = paint('#a5593f')
const soot = paint('#43394a', { grain: 0.12 })
const ash = paint('#8f8890', { grain: 0.1 })
const leather = paint('#8a5634', { grain: 0.06 }, ([x, y]) => (Math.abs(x) > 0.84 || y > 0.8 ? leatherSeam : null))
const leatherSeam = paint('#c98d57')
const kilnShirt = paint('#c8553a')
const bottleGlass = paint('#5fae9c', { gloss: 0.5 })
const strap = paint('#4b3336')
const moltenGlass = paint('#ffcf5a', { glow: true }, ([, y]) => (y < -0.1 ? hotGlass : null))
const hotGlass = paint('#ff8a3c', { glow: true })

// Tobin Ashgrove: a kiln door of a man with a kind face and goggles pushed up
const tobin = bust('tobin', (k) => {
  const skull: Skull = { at: [0, 1.44, 0.08], r: [0.54, 0.5, 0.48] }
  k.limb([-0.66, 0.3, -0.4], [-0.94, 1.74, -0.3], 0.055, 0.055, pewter)
  k.ball([-0.96, 1.86, -0.3], [0.2, 0.25, 0.2], moltenGlass)
  k.soft(0.2, () => {
    k.box([0, 0.22, -0.02], [1.0, 0.22, 0.4], 0.1, kilnShirt)
    k.both(() => k.ball([0.8, 0.54, -0.04], [0.4, 0.34, 0.38], kilnShirt))
    k.limb([0, 0.4, 0], [0, 0.86, -0.02], 0.48, 0.34, kilnShirt)
  })
  k.limb([0, 0.6, 0], [0, 1.1, 0.04], 0.36, 0.34, walnut)
  k.box([0, 0.2, 0.4], [0.5, 0.22, 0.07], 0.05, leather)
  k.both(() => {
    k.tube([[0.42, 0.34, 0.44], [0.5, 0.68, 0.34], [0.46, 0.88, 0.12]], 0.07, 0.07, strap)
    k.ball([0.42, 0.37, 0.5], [0.06, 0.06, 0.04], brass)
    k.ball([0.54, 1.38, 0.02], [0.09, 0.14, 0.1], walnutWarm)
  })
  k.soft(0.14, () => {
    k.ball(skull.at, skull.r, walnut)
    k.ball([0, 1.16, 0.14], [0.5, 0.32, 0.4], walnut)
  })
  k.soft(0.1, () => {
    k.ball([0, 0.9, 0.3], [0.42, 0.24, 0.3], soot)
    k.ball([0, 0.72, 0.36], [0.26, 0.2, 0.2], ash)
    k.both(() => {
      k.limb([0.5, 1.4, 0.12], [0.42, 1.0, 0.24], 0.07, 0.17, soot)
      k.tube([[0.02, 1.16, 0.58], [0.18, 1.13, 0.55], [0.35, 1.03, 0.46]], 0.075, 0.045, soot)
    })
  })
  k.ring([0, 1.74, 0.03], 0.48, 0.065, strap, [14, 0, 0])
  k.both(() => k.at({ pos: [0.2, 1.79, 0.46], rot: [-26, 18, 0] }, () => {
    k.ball([0, 0, 0], [0.15, 0.15, 0.06], bottleGlass)
    k.ring([0, 0, 0.02], 0.16, 0.045, brass, [90, 0, 0])
  }))
  k.limb([-0.04, 1.8, 0.52], [0.04, 1.8, 0.52], 0.035, 0.035, brass)
  gaze(k, skull, { x: 0.2, y: -0.02, size: [0.11, 0.13], iris: '#8a5a24', look: [0.2, 0.1] })
  brow(k, skull, [-0.33, 0.12], [-0.09, 0.18], 0.045, soot)
  brow(k, skull, [0.09, 0.18], [0.33, 0.12], 0.045, soot)
  k.ball([0, 1.28, 0.58], [0.12, 0.1, 0.11], walnutWarm)
  k.ball([0, 1.0, 0.56], [0.11, 0.045, 0.06], walnutWarm)
  k.ball(on(skull, 0.36, -0.16, -0.01), [0.08, 0.035, 0.03], ash)
})

const almond = paint('#eac199')
const almondWarm = paint('#dc9a7c')
const lacquer = paint('#2c3354', { gloss: 0.35 })
const frostLock = paint('#e6eef5')
const slate = paint('#66759c', {}, ([x]) => (Math.abs(x) < 0.03 ? slateDark : null))
const slateDark = paint('#414e74')
const lens = paint('#bfe6ee')

// Orla Quill: every edge ruled straight, a wind gauge spinning on her topknot
const orla = bust('orla', (k) => {
  const skull: Skull = { at: [0, 1.28, 0.04], r: [0.4, 0.48, 0.42] }
  k.limb([0, 0.4, 0], [0, 0.95, 0.02], 0.14, 0.14, almond)
  coatOf(k, 0.74, slate, 0.46)
  k.both(() => {
    k.plate([[0.02, 0], [0.34, 0], [0.42, 0.44], [0.26, 0.36]], 0.07, slateDark, { pos: [0, 0.56, 0.3], rot: [8, 34, 0] })
    k.box([0.56, 0.62, 0.02], [0.2, 0.04, 0.2], 0.03, brass, [0, 0, -16])
    for (const y of [0.42, 0.24, 0.08]) k.ball([0.17, y, 0.38], [0.045, 0.045, 0.03], brass)
  })
  k.ball([0, 1.42, -0.1], [0.49, 0.48, 0.46], lacquer)
  k.soft(0.1, () => {
    k.ball(skull.at, skull.r, almond)
    k.ball([0, 0.94, 0.18], [0.17, 0.18, 0.2], almond)
  })
  k.both((side) => {
    k.plate([[-0.02, 0.62], [0.2, 0.5], [0.24, -0.06], [0.06, -0.2], [-0.02, 0.1]], 0.12, lacquer, { pos: [0.3, 1.12, 0.22], rot: [0, 52, 0] })
    k.tube([[0.02, 1.76, 0.24], [0.22, 1.7, 0.32], [0.4, 1.52, 0.26]], 0.1, 0.07, side === -1 ? frostLock : lacquer)
  })
  k.ball([0, 1.92, -0.08], [0.2, 0.17, 0.2], lacquer)
  k.ring([0, 1.82, -0.08], 0.16, 0.04, brass)
  k.limb([0, 2.0, -0.08], [0, 2.26, -0.08], 0.03, 0.03, brass)
  for (const turn of [20, 140, 260]) k.at({ pos: [0, 2.24, -0.08], rot: [0, turn, 0] }, () => {
    k.limb([0, 0, 0], [0.34, 0, 0], 0.025, 0.025, brass)
    k.ball([0.38, 0, 0.02], [0.09, 0.1, 0.1], brass)
    k.ball([0.38, 0, 0.09], [0.07, 0.075, 0.05], slateDark)
  })
  gaze(k, skull, { x: 0.165, y: 0.0, size: [0.1, 0.1], iris: '#4d5a7c', style: 'angry', look: [-0.1, 0] })
  brow(k, skull, [-0.28, 0.17], [-0.07, 0.11], 0.028, lacquer)
  brow(k, skull, [0.07, 0.11], [0.28, 0.17], 0.028, lacquer)
  k.ring([0.175, 1.28, 0.49], 0.155, 0.032, brass, [90, 0, -12])
  k.tube([[0.32, 1.3, 0.44], [0.43, 1.36, 0.22], [0.46, 1.42, 0]], 0.028, 0.028, brass)
  k.ball(on(skull, 0, -0.15), [0.045, 0.06, 0.07], almondWarm)
  mouth(k, skull, [[-0.08, -0.31], [0.08, -0.31]], '#7a3440')
  k.ball([0.66, 0.4, 0.4], [0.13, 0.13, 0.09], almond)
  k.limb([0.78, 0.06, 0.26], [0.7, 0.3, 0.38], 0.13, 0.11, slate)
  k.at({ pos: [0.56, 0.54, 0.5], rot: [-10, 0, 10] }, () => {
    k.ring([0, 0, 0], 0.15, 0.04, brass, [90, 0, 0])
    k.ball([0, 0, 0], [0.14, 0.14, 0.04], lens)
    k.line([[0, 0, 0.06], [0.06, 0.09, 0.06]], '#b5383f')
  })
})

const elder = paint('#ab7049', { grain: 0.05 }, ([x, y, z]) => (y > 0.5 && z > 0 && Math.hypot(((x * 3 + 9.2) % 1) - 0.5, ((y * 6 + 9) % 1) - 0.5) < 0.2 ? elderSpot : null))
const elderSpot = paint('#8f5a3f')
const elderWarm = paint('#bd7152')
const drift = paint('#f0eef2', {}, ([x, y, z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 5 + y * 2.4)) < 0.2 ? driftShade : null))
const driftShade = paint('#bcbad0')
const midnight = paint('#3a4680', { grain: 0.05 })
const oldGold = paint('#b98a3c', { gloss: 0.4 })
const moonStone = paint('#d9f3ee', { glow: true })

// Halden Sable: bent by forty years at the machine, tide dial still turning behind him
const halden = bust('halden', (k) => {
  const skull: Skull = { at: [0, 1.22, 0.14], r: [0.43, 0.45, 0.43] }
  k.ring([0, 1.2, -0.42], 0.86, 0.055, oldGold, [90, 0, 0])
  for (const [i, turn] of [-64, -32, 0, 32, 64].entries()) {
    const a = (turn * Math.PI) / 180
    k.ball([Math.sin(a) * 0.86, 1.2 + Math.cos(a) * 0.86, -0.38], 0.085 + (2 - Math.abs(i - 2)) * 0.015, i === 2 ? moonStone : oldGold)
  }
  coatOf(k, 0.82, midnight, 0.44)
  k.limb([0, 0.5, 0], [0, 0.95, 0.08], 0.17, 0.17, elder)
  k.ring([0, 0.62, 0.04], 0.44, 0.1, oldGold, [10, 0, 0])
  for (const x of [-0.36, 0.36]) k.ball([x, 0.6, 0.36], 0.045, brass)
  k.soft(0.12, () => {
    k.ball(skull.at, skull.r, elder)
    k.ball([0, 0.96, 0.24], [0.26, 0.2, 0.24], elder)
  })
  k.both(() => {
    k.ball([0.42, 1.2, 0.06], [0.08, 0.13, 0.09], elderWarm)
    k.soft(0.1, () => {
      k.ball([0.44, 1.38, -0.1], [0.16, 0.18, 0.22], drift)
      k.cone([0.48, 1.42, -0.08], [0.76, 1.62, -0.14], 0.13, drift)
      k.cone([0.48, 1.3, -0.1], [0.78, 1.36, -0.14], 0.12, drift)
      k.cone([0.46, 1.2, -0.1], [0.7, 1.06, -0.1], 0.12, drift)
    })
  })
  k.soft(0.1, () => {
    k.ball([0, 0.88, 0.42], [0.3, 0.2, 0.2], drift)
    k.tube([[0, 0.84, 0.44], [0.02, 0.5, 0.52], [-0.03, 0.12, 0.5]], 0.25, 0.09, drift)
    k.both(() => {
      k.limb([0.38, 1.14, 0.24], [0.24, 0.9, 0.38], 0.07, 0.13, drift)
      k.tube([[0.02, 1.03, 0.58], [0.18, 0.99, 0.54], [0.34, 0.84, 0.48]], 0.07, 0.04, drift)
    })
  })
  gaze(k, skull, { x: 0.18, y: 0, size: [0.105, 0.13], iris: seaIris, style: 'calm', tilt: -18, look: [0.1, 0] })
  k.both(() => k.tube([on(skull, 0.1, 0.2, 0.02), on(skull, 0.24, 0.16, 0.06), [0.42, 1.28, 0.44], [0.47, 1.16, 0.46]], 0.055, 0.025, drift))
  k.both(() => k.line([on(skull, 0.1, -0.13, 0.04), on(skull, 0.22, -0.13, 0.04)], '#8a5238'))
  k.line([on(skull, -0.12, 0.29, 0.03), on(skull, 0.12, 0.29, 0.03)], '#8a5238')
  k.ball([0, 1.11, 0.6], [0.08, 0.1, 0.1], elderWarm)
  k.line([[-0.06, 0.93, 0.66], [0, 0.95, 0.67], [0.06, 0.93, 0.66]], '#7a4048')
})

const cocoa = paint('#7a4a34')
const cocoaWarm = paint('#99543f')
const kinky = paint('#453347', { grain: 0.22 })
const puff = paint('#453347', { grain: 0.22 }, ([x, y, z]) => (Math.hypot(x + 0.1, (y - 0.5) * 1.6, z - 0.75) < 0.4 ? chalkDust : null))
const chalkDust = paint('#a897ad', { grain: 0.3 })
const wingCape = paint('#c98d4f', {}, ([x, y]) => {
  const spot = Math.hypot(x - 0.36, y + 0.02)
  return spot < 0.07 ? wingDark : spot < 0.13 ? paper : spot < 0.18 ? wingDark : y < -0.2 || x > 0.62 ? wingDark : null
})
const wingDark = paint('#7a4459')
const board = paint('#3f4a55')
const frame = paint('#b98a58')
const chalkStick = paint('#fffdf6')

// Moth: small, chalky and afraid of nothing at all
const moth = bust('moth', (k) => {
  const skull: Skull = { at: [0, 1.16, 0.04], r: [0.52, 0.48, 0.47] }
  k.limb([0, 0.3, 0], [0, 0.8, 0.02], 0.13, 0.13, cocoa)
  coatOf(k, 0.58, wingDark, 0.34)
  k.both(() => k.plate(smooth([[0, 0.14], [0.36, 0.26], [0.72, 0.12], [0.66, -0.16], [0.36, -0.28], [0.06, -0.14]]), 0.08, wingCape, { pos: [0.02, 0.46, 0.26], rot: [-24, 16, -10] }))
  k.ball([0, 1.28, -0.1], [0.56, 0.48, 0.48], kinky)
  k.both(() => {
    k.ball([0.52, 1.68, -0.08], [0.3, 0.29, 0.27], puff)
    k.ring([0.38, 1.52, -0.04], 0.12, 0.05, mustard, [0, 0, 44])
    k.ball([0.51, 1.1, 0.02], [0.07, 0.11, 0.09], cocoaWarm)
  })
  k.soft(0.1, () => {
    k.ball(skull.at, skull.r, cocoa)
    k.both(() => k.ball([0.2, 0.96, 0.24], [0.2, 0.17, 0.2], cocoa))
  })
  k.soft(0.05, () => {
    k.both(() => k.tube([[0.02, 1.58, 0.3], [0.24, 1.52, 0.34], [0.44, 1.32, 0.24]], 0.09, 0.05, kinky))
    k.cone([0.02, 1.56, 0.36], [-0.12, 1.4, 0.52], 0.08, kinky)
  })
  k.limb([0.44, 1.2, 0.3], [0.68, 1.36, 0.1], 0.045, 0.045, chalkStick)
  gaze(k, skull, { x: 0.21, y: 0.02, size: [0.135, 0.16], iris: '#c9822e', style: 'bold', look: [0.1, 0.1] })
  brow(k, skull, [-0.32, 0.24], [-0.12, 0.22], 0.032, kinky)
  brow(k, skull, [0.12, 0.24], [0.32, 0.28], 0.032, kinky)
  k.ball(on(skull, 0, -0.13), [0.055, 0.045, 0.06], cocoaWarm)
  mouth(k, skull, [[-0.17, -0.21], [-0.1, -0.27], [0.1, -0.27], [0.17, -0.21]], '#3b1726', 4, 0.06)
  mouth(k, skull, [[-0.1, -0.25], [-0.03, -0.26]], '#fffdf6', 2, 0.06)
  mouth(k, skull, [[0.04, -0.26], [0.1, -0.25]], '#fffdf6', 2, 0.06)
  k.ball(on(skull, -0.32, -0.12, -0.02), [0.08, 0.04, 0.03], chalkDust)
  k.at({ pos: [0.02, 0.16, 0.5], rot: [-8, 0, -4] }, () => {
    k.box([0, 0, 0], [0.34, 0.2, 0.04], 0.03, frame)
    k.box([0, 0, 0.03], [0.28, 0.145, 0.03], 0.02, board)
    for (const x of [-0.2, -0.14, -0.08, -0.02]) k.line([[x, -0.07, 0.08], [x, 0.08, 0.08]], '#fffdf6')
    k.line([[-0.24, -0.05, 0.08], [0.02, 0.06, 0.08]], '#fffdf6')
    for (const x of [0.12, 0.19]) k.line([[x, -0.07, 0.08], [x, 0.08, 0.08]], '#fffdf6')
  })
})

const rosy = paint('#f3c3a4')
const rosyWarm = paint('#e58a74')
const curls = paint('#d08a3e', { grain: 0.1 })
const velvet = paint('#7d4a86', { grain: 0.05 })
const velvetDark = paint('#55305f')
const tweed = paint('#7c8a4c', { grain: 0.12 })
const tweedDark = paint('#586336', { grain: 0.1 })
const button = (k: Rig, at: V3, r: number, color: string, rot: V3 = [0, 0, 0]) => {
  const holes = paint('#3a2742')
  k.ball(at, [r, r, r * 0.45], paint(color, { gloss: 0.3 }, ([x, y]) => (Math.abs(Math.abs(x) - 0.28) < 0.13 && Math.abs(y) < 0.16 ? holes : null)), rot)
}

// Oddment: collector of lost buttons, delighted by the latest one
const odd = bust('odd', (k) => {
  const skull: Skull = { at: [0, 1.22, 0.06], r: [0.47, 0.42, 0.44] }
  k.limb([0, 0.4, 0], [0, 0.85, 0.02], 0.24, 0.24, rosy)
  coatOf(k, 0.94, tweed, 0.4)
  k.both(() => k.plate(smooth([[0, 0.1], [0.3, 0.32], [0.44, 0.1], [0.24, -0.26], [0.02, -0.44]]), 0.1, tweedDark, { pos: [0.02, 0.48, 0.34], rot: [-12, 12, 0] }))
  for (const [x, y, z, r, color] of [[-0.3, 0.52, 0.45, 0.085, '#e4574f'], [-0.18, 0.3, 0.47, 0.08, '#f2c15e'], [0.26, 0.42, 0.47, 0.085, '#4fa7d8'], [-0.6, 0.34, 0.34, 0.1, '#f6ead0'], [-0.46, 0.12, 0.38, 0.08, '#7fc08a'], [0.1, 0.12, 0.44, 0.085, '#e98ab0'], [-0.7, 0.58, 0.18, 0.075, '#f2a04f']] as const) button(k, [x, y, z], r, color, [-10, x * 30, x * 50])
  k.both(() => {
    k.ball([0.46, 1.2, 0], [0.08, 0.12, 0.09], rosyWarm)
    k.soft(0.05, () => {
      for (const [x, y, z, r] of [[0.46, 1.42, 0, 0.16], [0.52, 1.26, -0.08, 0.14], [0.5, 1.08, -0.02, 0.15], [0.44, 0.94, 0.1, 0.13], [0.36, 1.5, 0.14, 0.12]] as const) k.ball([x, y, z], r, curls)
    })
  })
  k.soft(0.12, () => {
    k.ball(skull.at, skull.r, rosy)
    k.both(() => k.ball([0.2, 0.98, 0.16], [0.26, 0.22, 0.26], rosy))
    k.ball([0, 0.86, 0.18], [0.24, 0.16, 0.22], rosy)
  })
  k.ball([0, 1.56, 0.02], [0.66, 0.1, 0.58], velvet, [-6, 0, 5])
  k.soft(0.1, () => {
    k.limb([0, 1.62, -0.02], [0.04, 1.86, -0.04], 0.4, 0.34, velvet)
    k.ball([0.12, 2.06, -0.06], [0.36, 0.17, 0.33], velvet, [0, 0, -16])
  })
  k.ring([0, 1.66, 0], 0.41, 0.055, velvetDark, [-6, 0, 5])
  button(k, [-0.22, 1.7, 0.38], 0.11, '#f2c15e', [-8, -28, 10])
  button(k, [0.08, 1.72, 0.44], 0.13, '#e4574f', [-8, 10, 30])
  button(k, [0.33, 1.72, 0.3], 0.1, '#6fc7c0', [-8, 48, -10])
  k.both(() => {
    k.ring(on(skull, 0.185, 0.02, 0.09), 0.165, 0.032, brass, [90, 0, 0])
    k.ball(on(skull, 0.32, -0.2, -0.03), [0.09, 0.07, 0.05], rosyWarm)
  })
  k.limb(on(skull, -0.03, 0.03, 0.1), on(skull, 0.03, 0.03, 0.1), 0.028, 0.028, brass)
  gaze(k, skull, { x: 0.185, y: 0.01, size: [0.115, 0.135], iris: '#5a7f3f', look: [0.7, 0] })
  brow(k, skull, [-0.3, 0.23], [-0.1, 0.25], 0.035, curls)
  brow(k, skull, [0.1, 0.25], [0.3, 0.25], 0.035, curls)
  k.ball([0, 1.1, 0.54], [0.12, 0.11, 0.12], rosyWarm)
  mouth(k, skull, [[-0.18, -0.24], [-0.09, -0.31], [0.09, -0.31], [0.18, -0.24]], '#7a2f3a', 2, 0.08)
  k.limb([0.84, 0.14, 0.3], [0.78, 0.42, 0.48], 0.18, 0.14, tweed)
  k.ball([0.74, 0.6, 0.54], [0.14, 0.14, 0.11], rosy)
  k.tube([[0.66, 0.68, 0.58], [0.62, 0.82, 0.62], [0.68, 0.92, 0.62]], 0.05, 0.045, rosy)
  k.tube([[0.82, 0.68, 0.58], [0.88, 0.82, 0.6], [0.82, 0.92, 0.6]], 0.05, 0.045, rosy)
  button(k, [0.75, 1.06, 0.6], 0.15, '#4fa7d8', [0, 8, 24])
})

export const PEOPLE: Creature[] = [juno, perrin, isolde, nettie, tobin, orla, halden, moth, odd]
