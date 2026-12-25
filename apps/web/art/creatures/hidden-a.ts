import type { V2, V3 } from '../kit/math.ts'
import { paint, tint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { bead } from '../outfits/bloom.ts'
import { glassRuff } from '../outfits/ember.ts'
import { lifebuoy } from '../outfits/tide.ts'
import { drawn, early, late } from './tide.ts'
import { paperBow } from './gale.ts'
import { mooringRing, steady } from './stone.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const around = (count: number, build: (angle: number, index: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}

// Undoes the kit's lean, keeps ground parts flat
const cancelLean = (k: Rig, p: Pose, build: () => void) => k.at({ rot: [p.wind * 9 + p.hurt * 14 - p.strike * 16, 0, 0] }, build)

const bib = paint('#f6e7c6')
const otterPelt = paint('#2f8fb8', { gloss: 0.15 })
const earSkin = paint('#2f8fb8', { gloss: 0.15 }, ([x, y, z]) => (z > 0 && Math.hypot((x - 0.13) / 0.11, (y - 0.04) / 0.13) < 1 ? earPink : null))
const earPink = paint('#d98a86')
const otterNose = paint('#3a2a48', { gloss: 0.4 })
const finRib = paint('#d97a45')
const tailFin = paint('#f2a65a', {}, ([x, y]) => (Math.abs(Math.sin(Math.atan2(x, y) * 5)) < 0.2 ? finRib : null))
const brassy = paint('#f0b53c', { gloss: 0.5 })
const salt = paint('#f4ead6')
const wine = paint('#8e2f45', { grain: 0.05 })
const wineDark = paint('#6b2238')
const coatBody = paint('#8e2f45', { grain: 0.05 }, ([x, y, z]) => {
  const gap = 0.36 - y * 0.12
  return z > 0 && Math.abs(x) < gap ? bib : z > 0 && Math.abs(x) < gap + 0.13 ? brassy : null
})
const saltHem = ([x, y]: V3) => (y < -0.86 + Math.sin(x * 40) * 0.03 ? salt : y < -0.75 && y > -0.8 ? brassy : null)
const tails = paint('#8e2f45', {}, saltHem)
const tailsFold = paint('#742840', {}, saltHem)

const clamLine = paint('#d8785e')
const clamInside = paint('#f7d9d2', { gloss: 0.4 })
const crackLine = paint('#5a2a3c')
const zigzag = (y: number) => Math.abs((((y * 4.4) % 1) + 1) % 1 - 0.5) * 0.2
const cracked = (x: number, y: number) => y > -0.02 && Math.abs(x - 0.2 - zigzag(y) - y * 0.42) < 0.024
const ribbed = (x: number, y: number) => Math.abs(Math.sin(Math.atan2(x, y + 0.36) * 5.5)) < 0.24
const clamHat = paint('#fbe3c4', { gloss: 0.2 }, ([x, y, z]) => {
  if (cracked(x, y)) return crackLine
  if (z < -0.02) return clamInside
  return ribbed(x, y) ? clamLine : null
})
const clamCrown = paint('#fbe3c4', { gloss: 0.2 }, ([x, y, z]) => (z < -0.55 ? null : ribbed(x * 0.5, y * 0.3 - 0.04) ? clamLine : null))
const hatFan = (() => {
  const rim = steps(18).map((t, i): V2 => {
    const angle = (t - 0.5) * 2.9
    const reach = i % 2 ? 1.04 : 0.93
    return [Math.sin(angle) * reach * 0.9, Math.cos(angle) * reach * 0.68 - 0.14]
  })
  rim.splice(12, 2, [0.42, 0.42], [0.4, 0.24], [0.56, 0.3])
  return [...rim, [0.4, -0.2], [-0.4, -0.2]] as V2[]
})()
const hat = (k: Rig) => {
  k.plate(hatFan, 0.08, clamHat, { round: 0.03 })
  k.ball([0, -0.05, -0.2], [0.5, 0.3, 0.27], clamCrown)
  k.both(() => k.plate([[0, -0.06], [0.2, -0.1], [0.24, -0.26], [0, -0.3]], 0.06, clamLine, { pos: [0, 0, 0.06], round: 0.02 }))
}

const pearl = paint('#e4f3f1', { gloss: 0.5 }, ([, y]) => (y > 0.14 && Math.abs(Math.sin(y * 9)) < 0.14 ? pearlBand : null))
const pearlBand = paint('#93bccb')
const keen = paint('#8ff5ea', { glow: true })

// Curved razor shell, edge on one side
const razor = steps(8)
const bladeArc = (t: number): V2 => [-(t * t) * 0.5, t * 1.5]
const bladeBack = razor.map((t): V2 => [bladeArc(t)[0] + 0.075 * (1 - t ** 4), bladeArc(t)[1]])
const bladeEdge = razor.map((t): V2 => [bladeArc(t)[0] - 0.08 * (1 - t ** 5) - 0.01, bladeArc(t)[1] + (t === 1 ? 0.04 : 0)])
const bladeRim = razor.map((t): V2 => [bladeArc(t)[0] - 0.17 * (1 - t ** 5) - 0.02, bladeArc(t)[1] + (t === 1 ? 0.06 : 0)])

function cutlass(k: Rig) {
  k.plate([...bladeBack, ...[...bladeEdge].reverse()], 0.05, pearl, { round: 0.015 })
  k.plate([...bladeEdge, ...[...bladeRim].reverse()], 0.02, keen, { round: 0.008 })
  k.limb([0, 0.03, 0], [0.02, -0.26, 0], 0.05, 0.055, wineDark)
  k.ball([0.02, -0.3, 0], 0.075, brassy)
  k.tube([[0.1, 0.02, 0], [0, 0, 0.12], [-0.14, -0.02, 0.06], [-0.13, -0.18, 0.03], [0.02, -0.28, 0.02]], 0.045, 0.04, brassy)
}
const cuff = paint('#8e2f45', { grain: 0.05 }, ([, y]) => (y > 1.12 ? salt : y > 0.95 ? brassy : null))
function sleeve(k: Rig, shoulder: V3, elbow: V3, hand: V3) {
  const at = (t: number) => elbow.map((v, i) => v + (hand[i]! - v) * t) as V3
  k.limb(shoulder, elbow, 0.145, 0.12, wine)
  k.limb(elbow, at(0.72), 0.12, 0.18, cuff)
  k.limb(at(0.8), hand, 0.09, 0.11, otterPelt)
  k.ball(hand, 0.13, otterPelt)
}

const cardFace = paint('#fff8e6', {}, ([x, y]) => (Math.abs(x) + Math.abs(y) * 0.8 < 0.07 ? cardInk : null))
const cardInk = paint('#d5452f')
const card = (k: Rig, pos: V3, rot: V3) => k.plate([[-0.11, -0.16], [0.11, -0.16], [0.11, 0.16], [-0.11, 0.16]], 0.03, cardFace, { pos, rot, round: 0.015 })
const throat = paint('#7a2f4a')

const buccanotter: Creature = {
  id: 'buccanotter', size: 1, head: { at: [0, 2.48, 0.2], r: 0.88 },
  build(k, p) {
    const sway = wave(p, 0.1)
    const doff = p.cast
    const [bluff, shuffle] = [early(p), late(p)]
    const sit = Math.max(p.sleep, p.rest)
    const drop: V3 = [0, -sit * 0.74, 0]
    const bare = doff || p.sad || p.joy
    k.soft(0.1, () => {
      k.at({ pos: drop }, () => {
        k.ball([0, 1.1, -0.02], [0.25, 0.25, 0.22], otterPelt)
        k.limb([0, 1.1, 0], [0, 1.6, 0.02], 0.21, 0.24, otterPelt)
      })
      k.both((side) => {
        const stride = side * (0.16 + p.strike * 0.32) + p.wind * -0.06
        const out = side === 1 ? 0.36 : 0.26
        const lift = side === 1 ? p.strike * 0.14 + p.joy * 0.42 : 0
        const foot = drawn([out, 0.16 + lift, stride + (side === 1 ? p.joy * 0.3 : 0)], [sit, [0.38, 0.14, 0.78]])
        k.tube([drawn([0.15, 1.05, 0], [sit, [0.15, 0.3, 0]]), drawn([0.24, 0.62, 0.08 + stride * 0.7], [side === 1 ? p.joy : 0, [0.4, 0.82, 0.42]], [sit, [0.32, side === 1 ? 0.62 : 0.3, 0.42]]), foot], 0.18, 0.095, otterPelt)
        k.limb([foot[0], foot[1] - 0.07, foot[2]], drawn([foot[0] + 0.08, foot[1] - 0.09, foot[2] + 0.28], [sit, [0.44, 0.36, 0.9]]), 0.1, 0.12, otterPelt)
      })
      k.tube([drawn([0, 1.0, -0.18], [sit, [0, 0.3, -0.18]]), drawn([0.12, 0.6, -0.5], [sit, [0.24, 0.2, -0.46]]), drawn([0.16 + sway, 0.4, -0.9], [sit, [0.5, 0.16, -0.42]], [p.sad, [0.1, 0.17, -0.7]]), drawn([0.16 + sway * 2, 0.62, -1.16], [sit, [0.66, 0.16, -0.14]], [p.sad, [-0.04, 0.17, -0.84]])], 0.16, 0.08, otterPelt)
    })
    k.plate([[0, 0], [0.32, 0.2], [0.27, 0.52], [0, 0.36], [-0.27, 0.52], [-0.32, 0.2]], 0.06, tailFin, { pos: drawn([0.16 + sway * 2, 0.62, -1.16], [sit, [0.68, 0.16, -0.1]], [p.sad, [-0.05, 0.17, -0.84]]), rot: [-18 + sit * 98 - p.sad * 62, 0, 0] })
    k.at({ pos: drop }, () => {
      k.ball([0, 1.62, 0], [0.33, 0.42, 0.29], coatBody)
      const PANELS = 9
      for (let i = 0; i < PANELS; i++) if (i !== 4) {
        const heading = 58 + (250 * i) / (PANELS - 1) + (i === 3 ? 5 : i === 5 ? -5 : 0)
        const leeward = Math.cos(((heading - 130) * Math.PI) / 180)
        const flare = 17 + leeward * 12 + wave(p, 6, i / PANELS) * (1.2 + leeward) + p.strike * 14 + p.cast * 20 - p.wind * 6 + sit * 48 + p.sleep * 7 + (p.joy + shuffle) * 16
        k.at({ rot: [0, heading, 0] }, () => k.plate([[-0.09, 0.02], [0.09, 0.02], [0.19, -0.92], [0.05, -1.0], [-0.19, -0.9]], 0.05, i % 2 ? tails : tailsFold, { pos: [0, 1.34, 0.19], rot: [-flare, 0, 0] }))
      }
      k.ring([0, 1.29, 0], 0.235, 0.075, tailFin, [4, 0, -5])
      k.ball([0.16, 1.25, 0.23], [0.09, 0.09, 0.06], tailFin)
      for (const [turn, long] of [[14, 0.5], [-8, 0.36]] as const) k.plate([[-0.05, 0], [0.05, 0], [0.09, -long], [-0.04, -long * 0.9]], 0.03, tailFin, { pos: [0.17, 1.23, 0.27], rot: [-16 - p.strike * 20, 20, turn + wave(p, 9, 0.2)] })
      for (let i = 0; i < 7; i++) k.at({ pos: [0, 1.9, 0], rot: [0, 78 + i * 34, 0] }, () => k.plate([[-0.1, 0], [0.1, 0], [0.16, 0.26], [-0.16, 0.26]], 0.05, i % 2 ? wine : wineDark, { pos: [0, 0, 0.19], rot: [30, 0, 0] }))
      k.both((side) => { for (const [y, z] of [[1.78, 0.25], [1.6, 0.28], [1.42, 0.26]] as const) if (side === 1 || y !== 1.42) k.ball([0.19, y, z], 0.045, brassy) })
      if (k.skin) k.at({ pos: [0.36, 1.02, 0.12], rot: [0, 62, 0] }, () => lifebuoy(k, 0.24, 0.085))

      const guard: V3 = [-0.8 + p.wind * 1.16 + p.strike * 0.2, 1.34 + p.wind * 0.3 + p.strike * 0.2 - doff * 0.1, 0.5 + p.wind * 0.12 + p.strike * 0.45 - doff * 0.2]
      const stuck = sit || bluff || shuffle
      const hilt: V3 = stuck ? [-0.98 + sit * 0.04, 1.42 + sit * 0.74, 0.1 + sit * 0.3] : drawn(guard, [p.eat + p.sad, [-0.66, 1.06, 0.26]], [p.joy, [-0.84, 1.5, 0.5]])
      const left = drawn(hilt, [bluff, [-0.16, 1.74, 0.72]], [shuffle, [-0.62, 1.2, 0.62]], [p.sleep, [-0.3, 1.2, 0.34]])
      sleeve(k, [-0.28, 1.8, 0], drawn([-0.62 + p.wind * 0.36, 1.52 - p.wind * 0.06 + p.strike * 0.16, 0.1 + p.wind * 0.3 + p.strike * 0.36], [p.eat + p.sad, [-0.56, 1.42, 0.02]], [bluff, [-0.6, 1.46, 0.3]], [shuffle, [-0.66, 1.52, 0.2]], [p.sleep, [-0.54, 1.4, 0.1]]), left)
      const slope: V3 = stuck ? [0, 14, 180 - sit * 4] : [8 + p.strike * 60 + (p.eat + p.sad) * 132, p.wind * 20, 14 + wave(p, 3, 0.1) - p.wind * 74 - p.strike * 6 + doff * 22 + p.joy * 20]
      k.at({ pos: [hilt[0], hilt[1] + 0.02, hilt[2] + 0.06], rot: slope }, () => k.at({ rot: [0, p.strike * 78, 0] }, () => cutlass(k)))
      const right = drawn([0.36 + doff * 0.62, 1.26 + doff * 0.36, 0.24 + doff * 0.2], [p.eat, [0.26, 2.0, 0.66]], [p.joy, [0.74, 2.06, 0.4]], [p.sad, [0.12, 1.5, 0.5]], [p.rest, [0.6, 1.44, 0.6]], [p.sleep, [0.1, 1.2, 0.42]], [bluff, [0.24, 1.7, 0.76]], [shuffle, [0.8, 1.72, 0.52]])
      sleeve(k, [0.28, 1.8, 0], drawn([0.66, 1.5 + doff * 0.12, -0.08 + doff * 0.2], [p.eat, [0.66, 1.62, 0.34]], [p.joy, [0.7, 1.78, 0.06]], [p.sad + p.sleep, [0.6, 1.46, 0.16]], [bluff, [0.66, 1.5, 0.3]], [shuffle, [0.7, 1.5, 0.14]]), right)
      if (doff) k.at({ pos: [1.16, 1.86, 0.44], rot: [-6, 6, -52], scale: 0.95 }, () => hat(k))
      if (p.joy) k.at({ pos: [0.78, 2.24, 0.5], rot: [-6, 6, -20 + wave(p, 16)], scale: 0.72 }, () => hat(k))
      if (p.sad) k.at({ pos: [0.06, 1.44, 0.62], rot: [-14, 0, -8], scale: 0.8 }, () => hat(k))
      if (p.eat && p.eat < 1) k.at({ pos: [0.14, 2.12, 0.72], rot: [-60, 0, 0], scale: 0.3 }, () => hat(k))
      if (bluff) for (let i = 0; i < 5; i++) k.at({ pos: [0.04, 1.66, 0.88 + i * 0.012], rot: [-8, 0, (2 - i) * 21] }, () => card(k, [0, 0.26, 0], [0, 0, 0]))
      if (shuffle) {
        for (let i = 0; i < 7; i++) k.at({ pos: [0.82, 1.7, 0.6 + i * 0.012], rot: [-6, 4, 66 - i * 27], scale: 1.25 }, () => card(k, [0, 0.36, 0], [0, 0, 0]))
        // Out of the other sleeve
        for (const [x, y, z, roll] of [[-0.44, 0.98, 0.76, 24], [-0.6, 0.62, 0.86, -38], [-0.3, 0.3, 0.98, 70]] as const) card(k, [x, y, z], [-14, 8, roll])
      }

      k.at({ pos: [0, 2.28, 0.12], rot: [p.strike * -6 - p.wind * 6 + doff * 10 + wave(p, 1.5) + p.sleep * 6, p.view === 'front' ? 4 : -10, 5 - p.hurt * 12 + doff * 6 + p.sleep * 8 - p.joy * 6], scale: 1.22 }, () => {
        k.soft(0.1, () => {
          k.limb([0, -0.36, -0.06], [0, 0, 0], 0.15, 0.2, otterPelt)
          k.ball([0, 0.06, 0.02], [0.37, 0.32, 0.34], otterPelt)
          if (bare) k.both(() => k.cone([0.05, 0.34, 0.1], [0.12, 0.5, 0.02], 0.09, otterPelt))
        })
        const wink = p.blink && !p.hurt
        k.both((side) => {
          k.ball([0.1, -0.07, 0.32], [0.14, 0.1, 0.1], bib)
          k.limb([0.09, 0.27, 0.3], [0.25, 0.27 + (side === 1 ? 0.05 : 0), 0.22], 0.035, 0.03, bib)
          if (wink && side === -1) {
            k.eye([0.18, 0.11, 0.32], [0.45, 0.04, 1], [0.11, 0.13], { style: 'glow', iris: '#fff8e8', white: '#1b1330' })
          } else k.eye([0.18, 0.11, 0.32], [0.45, 0.04, 1], [0.12, 0.14], { style: 'sly', iris: '#2f9ad0', tilt: 4 })
          if (side === 1) k.plate([[0, -0.12], [0.14, -0.18], [0.29, -0.13], [0.36, -0.01], [0.2, 0.03], [0.34, 0.13], [0.26, 0.26], [0.08, 0.28], [-0.02, 0.14]], 0.07, earSkin, { pos: [0.33, 0.08, 0.0], rot: [0, 4, -6 + wave(p, 5, 0.3) - p.hurt * 20 - p.sad * 26], round: 0.025 })
          else k.ball([0.41, 0.13, -0.02], [0.13, 0.15, 0.08], otterPelt)
        })
        k.ball([0.52, -0.14, 0.02], 0.055, brassy)
        k.ball([0, 0.02, 0.41], [0.085, 0.06, 0.06], otterNose)
        k.line([[-0.04, -0.13, 0.42], [0.08, -0.13, 0.41], [0.19, -0.06, 0.36]], '#3a2040')
        if (p.joy || shuffle || (p.eat && p.eat < 1)) k.ball([0.04, -0.15, 0.36], [0.11, 0.08, 0.06], throat)
        const low = p.sleep + bluff * 0.45
        if (!bare) k.at({ pos: [0, 0.42 - low * 0.16, 0.12 + low * 0.12], rot: [-16 + low * 34, 0, -10], scale: 0.86 }, () => hat(k))
        k.wear([0, 0.06, 0], 0.37)
      })
    })
  },
}

const FIRE = ['#fff3b0', '#ffd24a', '#ffa22a', '#ff7420', '#ee4a24', '#c92f32'].map((color) => paint(color, { glow: true }))
const ember = paint('#ffc24a', { glow: true })
const soot = paint('#2b2338', { gloss: 0.25 })
const sootLight = paint('#40354e', { gloss: 0.25 })
const paleAsh = paint('#f4dcc0')
const sootInk = '#1d1428'
const SPOTS: V3[] = [[0.8, 0.5, 0.1], [0.75, 0.55, -0.5], [0.95, 0.05, -0.2], [0.85, 0.3, 0.6], [0.6, 0.75, -0.2], [0.9, 0.1, 0.4]]
const emberPelt = (t: number) => paint('#c4492c', { gloss: 0.12 }, ([x, y, z]) => {
  const spot = SPOTS.findIndex(([a, b, c]) => Math.hypot(Math.abs(x) - a, y - b, z - c) < 0.17)
  if (spot >= 0) return Math.sin((t - spot / SPOTS.length) * TAU) > 0.2 ? FIRE[0]! : ember
  return y < -0.55 + Math.sin(z * 9) * 0.1 ? soot : null
})
const hide = paint('#c4492c', { gloss: 0.12 })
const chest = paint('#c4492c', { gloss: 0.12 }, ([x, , z]) => (z > 0.55 && Math.abs(x) < 0.5 ? paleAsh : null))
const thighFade = paint('#c4492c', { gloss: 0.12 }, ([x, y]) => (y > 0.42 + Math.sin(x * 6) * 0.12 ? soot : null))
const earIn = paint('#c4492c', {}, ([x, y]) => (((x - 0.25) / 0.2) ** 2 + ((y - 0.025) / 0.055) ** 2 < 1 ? paleAsh : null))

const OUTER = [2, 3, 4, 5, 5]
const INNER = [0, 0, 1, 2, 3]

// Every fire on it burns as high as it feels
const spirits = (p: Pose) => 1 - p.sleep * 0.42 - p.sad * 0.5 - p.rest * 0.15 - early(p) * 0.68 + late(p) * 0.18

// One tongue of fire bending in the wind
function tongue(k: Rig, p: Pose, root: V3, stretch: V3, width: number, delay: number, { bend = 0.12, count = 6, curl = 0.16, tones = [0, 1, 2, 3, 4, 5] } = {}) {
  const reach = stretch.map((v) => v * spirits(p)) as V3
  const thick = width * (0.4 + spirits(p) * 0.6)
  const length = Math.hypot(...reach)
  const points = steps(count).map((t): V3 => {
    const roll = Math.sin((t * 0.9 - p.t + delay) * TAU) * bend * t * length
    return [root[0] + reach[0] * t, root[1] + reach[1] * t + roll + t * t * length * curl, root[2] + reach[2] * t - roll * 0.3]
  })
  for (let i = 0; i < count; i++) {
    const wide = (t: number) => thick * (1 - t) ** 0.7 * (0.75 + Math.sin(t * 5) * 0.3) + 0.012
    k.limb(points[i]!, points[i + 1]!, wide(i / count), wide((i + 1) / count), (early(p) ? EMBERS : FIRE)[tones[Math.round((i / (count - 1)) * (tones.length - 1))]!]!)
  }
}
const EMBERS = ['#d9583a', '#c24a34', '#a33e34', '#7d3338', '#5a2c3a', '#452638'].map((color) => paint(color))

const melonFlesh = paint('#ff6f7d', { gloss: 0.4 }, ([x, y]) => (y < -0.19 + x * x * 0.5 ? melonRind : Math.abs(Math.sin(x * 22) * Math.cos(y * 26)) > 0.86 ? soot : null))
const melonRind = paint('#5fb06a')
const melon = (k: Rig, at: V3) => k.plate([[-0.26, 0.06], [0.26, 0.06], [0.2, -0.12], [0, -0.22], [-0.2, -0.12]], 0.08, melonFlesh, { pos: at, rot: [0, 40, 0], round: 0.03 })

// All of it comes back at once
function flashover(k: Rig, p: Pose) {
  k.at({ pos: [0, 1.62, 0.1], rot: [0, 56, 0] }, () => {
    for (let i = 0; i < 12; i++) k.at({ rot: [0, 0, i * 30 + 12] }, () => {
      const far = i % 2 ? 1.06 : 1.22
      k.tube([[0, far, 0], [0.05, far + 0.14, 0], [-0.03, far + 0.3 + wave(p, 0.04, i / 5), 0]], 0.1, 0.015, FIRE[i % 2 ? 2 : 1]!)
    })
  })
}

const shallowSea = paint('#5fb7d4', { gloss: 0.5 })

// Buck that sleeps with its legs in the sea
const blazehart: Creature = {
  id: 'blazehart', size: 1, head: { at: [0.1, 2.6, 0.95], r: 0.98 },
  build(k, p) {
    const skin = emberPelt(p.t)
    const run = p.strike
    const gather = p.wind
    const [holds, bursts] = [early(p), late(p)]
    const rear = p.cast + p.joy * 0.3 + bursts * 0.35
    cancelLean(k, p, () => k.at({ rot: [0, p.view === 'front' ? -22 : -16, 0], pos: [0, run * 0.05 - gather * 0.02 - p.joy * 0.02 + p.walk * 0.13, run * 0.1] }, () => k.at({ pos: [0, 0, -0.8], rot: [run * 3 - rear * 11 - gather * 2 - p.hurt * 5, 0, 0] }, () => k.at({ pos: [0, 0, 0.8] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 1.52, 0.4], [0.26, 0.36, 0.34], chest)
        k.ball([0, 1.56, -0.08], [0.21, 0.23, 0.52], skin)
        k.ball([0, 1.54, -0.52], [0.25, 0.31, 0.3], skin)
      })
      k.both((side) => {
        const near = side === 1
        const front: V3[] = near
          ? [[0.17, 1.42, 0.46], [0.18, 1.2 + run * 0.12 + rear * 0.1, 0.98 + run * 0.14], [0.18, 0.76 + run * 0.3 + rear * 0.12, 0.86 + run * 0.64]]
          : [[0.17, 1.42, 0.46], [0.18, 0.84 + run * 0.34 + rear * 0.26, 0.46 + run * 0.5 + rear * 0.4], [0.18, 0.16 + run * 0.7 + rear * 0.5, 0.4 + run * 0.96 + rear * 0.3]]
        const back: V3[] = near
          ? [[0.17, 1.46, -0.56], [0.2, 0.98, -0.44 - run * 0.4], [0.2, 0.66 - run * 0.05, -0.86 - run * 0.3], [0.2, 0.14 + run * 0.2, -0.74 - run * 0.6]]
          : [[0.17, 1.46, -0.56], [0.2, 1.0, -0.62 - run * 0.16], [0.2, 0.7, -1.04 - run * 0.06], [0.2, 0.14, -1.12 - run * 0.16]]
        k.soft(0.06, () => {
          k.limb(front[0]!, front[1]!, 0.16, 0.08, thighFade)
          k.limb(front[1]!, front[2]!, 0.078, 0.05, soot)
          k.limb(back[0]!, back[1]!, 0.22, 0.1, thighFade)
          k.limb(back[1]!, back[2]!, 0.1, 0.062, soot)
          k.limb(back[2]!, back[3]!, 0.062, 0.05, soot)
        })
        for (const foot of [front[2]!, back[3]!]) {
          k.limb([foot[0], foot[1] + 0.02, foot[2]], [foot[0], foot[1] - 0.1, foot[2] + 0.06], 0.06, 0.09, sootLight)
          tongue(k, p, [foot[0], foot[1] + 0.09, foot[2] - 0.03], [0, 0.14, -0.3], 0.08, foot[2], { count: 3, tones: [1, 3, 4] })
        }
      })
      k.soft(0.05, () => {
        tongue(k, p, [0, 1.76, -0.7], [0, 0.26, -1.0], 0.17, 0.1, { bend: 0.16, curl: 0.24, tones: OUTER })
        tongue(k, p, [0, 1.66, -0.74], [0, -0.12, -0.8], 0.15, 0.35, { bend: 0.16, tones: OUTER })
        k.both(() => tongue(k, p, [0.06, 1.72, -0.72], [0.02, 0.1, -0.62], 0.13, 0.2, { bend: 0.14, tones: INNER }))
      })
      k.at({ pos: [0, 1.72, 0.52], rot: [run * 34 - gather * 12 + rear * 12 + p.hurt * -10 - holds * 10 + p.sleep * 22 + p.sad * 14 + p.joy * 6, p.view === 'front' ? 14 + p.rest * 116 : -6 + p.rest * 150, 0] }, () => {
        k.soft(0.1, () => {
          k.limb([0, -0.1, -0.06], [0, 0.52, 0.24], 0.23, 0.13, hide)
          k.ball([0, 0.68, 0.34], [0.2, 0.21, 0.23], hide)
          k.limb([0, 0.62, 0.46], [0, 0.52, 0.7], 0.135, 0.09, paleAsh)
        })
        k.ball([0, 0.53, 0.78], [0.075, 0.06, 0.05], soot)
        // Long red tongues behind short bright ones
        for (const [y, z, up, back, thick, delay] of [
          [0.7, 0.14, 0.12, -0.95, 0.1, 0], [0.5, 0.06, 0.06, -1.2, 0.12, 0.2], [0.28, -0.02, 0.02, -1.3, 0.13, 0.4], [0.08, -0.1, 0.0, -1.15, 0.12, 0.6], [-0.08, -0.18, 0.02, -0.8, 0.1, 0.8],
        ] as const) {
          const reach: V3 = [0, up + rear * 0.3, back * (1 - gather * 0.2)]
          tongue(k, p, [0, y, z], reach, thick, delay, { bend: 0.13, curl: 0.18, tones: OUTER })
          k.both(() => tongue(k, p, [0.05, y + 0.06, z + 0.02], [0.05, reach[1], reach[2] * 0.55], thick * 0.85, delay, { bend: 0.13, curl: 0.18, tones: INNER }))
        }
        k.both((side) => {
          k.eye([0.17, 0.7, 0.47], [0.9, 0.04, 0.8], [0.11, 0.125], { style: 'calm', iris: '#ffa726', dark: '#2a1020', tilt: -8, look: [0, p.sad * -0.6] })
          k.plate([[0, 0.05], [0.16, 0.13], [0.36, 0.12], [0.52, 0.03], [0.34, -0.06], [0.14, -0.08], [0, -0.05]], 0.05, earIn, { pos: [0.17, 0.78, 0.26], rot: [0, 34, wave(p, 7) + 20 - p.hurt * 40 - run * 18 - p.sad * 44 - p.sleep * 24], round: 0.02 })
          const beam = [[0.08, 0.86, 0.34], [0.16, 1.12, 0.2], [0.28, 1.3, -0.1], [0.38, 1.42, -0.46], [0.42, 1.62, -0.84]] as V3[]
          k.soft(0.03, () => {
            for (let i = 0; i < 4; i++) k.limb(beam[i]!, beam[i + 1]!, 0.075 - i * 0.008, 0.067 - i * 0.012, FIRE[4 - i]!)
            const tines = { count: 4, tones: [3, 2, 1, 0] }
            tongue(k, p, beam[1]!, [0.02, 0.44, 0.16], 0.075, 0.2 + side * 0.1, tines)
            tongue(k, p, beam[2]!, [0.06, 0.46, 0.04], 0.075, 0.45 + side * 0.1, tines)
            tongue(k, p, beam[3]!, [0.1, 0.42, 0.0], 0.07, 0.7 + side * 0.1, tines)
          })
        })
        if (p.eat) melon(k, [0, 0.4 - (1 - p.eat) * 0.12, 0.86])
        if (k.skin) k.at({ pos: [0, 0.14, 0.06], rot: [26, 0, 0] }, () => glassRuff(k, p, 0.42))
        k.wear([0, 0.7, 0.34], 0.27)
        k.line([[-0.06, 0.45, 0.76], [0.06, 0.45, 0.76]], sootInk)
      })
      if (p.sleep) k.at({ pos: [0, 0.13, -0.32] }, () => {
        k.ball([0, 0, 0], [0.5, 0.03, 0.98], shallowSea)
        k.ring([-0.18, 0.02, 0.7], 0.14, 0.025, bib)
        k.ring([-0.18, 0.02, -0.78], 0.14, 0.025, bib)
      })
      if (bursts) flashover(k, p)
    }))))
  },
}

const brambleCream = paint('#f4dfbd')
const brambleNose = paint('#33203a', { gloss: 0.5 })
const strand = paint('#5f5382', { gloss: 0.25 })
const weaveGap = paint('#1d1630')
const underside = paint('#352b4a')
const helmet = paint('#463c60', { gloss: 0.35 })
const cane = paint('#93415a', { gloss: 0.15 })
const lance = paint('#443a5c', { gloss: 0.3 }, ([, y]) => (y > 0.7 ? lanceTip : null))
const lanceTip = paint('#f0dcb0', { gloss: 0.3 })
const berry = paint('#8b3fd6', { gloss: 0.7 })
const leaf = paint('#5f9a4a')
const pinkPetal = paint('#f08fbd')
const pollen = paint('#ffd45e', { glow: true })
const helmDark = paint('#150f24', { contrast: 0.4 })
const bramblePaw = paint('#a8705a')

function thorn(k: Rig, root: V3, tip: V3, radius: number) {
  const at = (t: number) => root.map((v, i) => v + (tip[i]! - v) * t) as V3
  k.limb(root, tip, radius, radius * 0.1, lance)
  k.limb(root, at(0.1), radius * 1.6, radius * 1.25, cane)
  if (k.skin) bead(k, at(0.9), 0.03 + radius * 0.5)
}
function pinkBlossom(k: Rig, pos: V3, rot: V3, size: number) {
  k.at({ pos, rot, scale: size }, () => {
    around(5, (a) => k.at({ rot: [0, 0, a] }, () => k.ball([0, 0.62, 0], [0.46, 0.5, 0.2], pinkPetal, [18, 0, 0])))
    k.ball([0, 0, 0.1], [0.32, 0.32, 0.26], pollen)
  })
}
function berries(k: Rig, at: V3, size: number, swing: number) {
  k.at({ pos: at, rot: [0, 0, swing], scale: size }, () => {
    for (const [x, y, z] of [[0, 0, 0], [0.17, -0.1, 0.06], [-0.16, -0.12, 0.04], [0.02, -0.25, 0.08]] as V3[]) k.ball([x, y, z], 0.14, berry)
  })
}

const nettle = paint('#7fb84e', { grain: 0.1 })
const wickCord = paint('#fff4dc', {}, ([, y]) => (Math.abs(((y * 5) % 1) - 0.5) < 0.16 ? wickTwist : null))
const wickTwist = paint('#d9b98a')

// Kept dry all this time
function dryWick(k: Rig, p: Pose) {
  const sway = wave(p, 0.03)
  k.tube([[0.02, 0.5, 0.06], [-0.12, 0.84, 0.28], [-0.34, 0.88, 0.56], [-0.46 + sway, 0.74, 0.78]], 0.055, 0.035, cane)
  k.at({ pos: [-0.46 + sway, 0.66, 0.8] }, () => {
    k.ring([0, 0, 0], 0.08, 0.045, cane)
    k.tube([[0, -0.02, 0], [0.05, -0.18, 0], [-0.03, -0.36, 0], [0.02, -0.54, 0]], 0.08, 0.09, wickCord)
  })
}

// The shell folds like a woodlouse: rims turn round an axle at the hips
const HUB: V3 = [0, 0.56, -0.16]
const LUMPS: { center: V3; reach: V3 }[] = [{ center: [0, 0.9, -0.16], reach: [0.86, 0.6, 1.0] }, { center: [0, 0.58, -0.16], reach: [0.98, 0.4, 1.12] }]
const RIMS = [-0.66, -0.08, 0.48, 1.02, 1.5]
const onShell = (side: number, turn: number, out = 1): V3 => {
  const heading: V3 = [Math.sin(side), Math.cos(side) * Math.cos(turn), -Math.cos(side) * Math.sin(turn)]
  const far = Math.max(...LUMPS.map(({ center, reach }) => {
    const from = HUB.map((v, i) => (v - center[i]!) / reach[i]!)
    const along = heading.map((v, i) => v / reach[i]!)
    const [a, b, c] = [along.reduce((sum, v) => sum + v * v, 0), along.reduce((sum, v, i) => sum + v * from[i]!, 0), from.reduce((sum, v) => sum + v * v, -1)]
    return (-b + Math.sqrt(b * b - a * c)) / a
  }))
  return HUB.map((v, i) => v + heading[i]! * far * out) as V3
}
// Basket weave, light leaking through the seams
const basket = ({ center, reach }: (typeof LUMPS)[number], seam: Material, holes: Material) => paint('#3d3354', { gloss: 0.2 }, (u) => {
  const [x, y, z] = u.map((v, i) => v * reach[i]! + center[i]! - HUB[i]!) as V3
  const turn = Math.atan2(-z, y)
  if (y < -0.12 || turn < RIMS[0]! || turn > RIMS[4]! + 0.1) return underside
  if (RIMS.some((rim) => turn > rim && turn - rim < 0.16)) return seam
  const [a, b] = [Math.asin(x / Math.hypot(x, y, z)) / 0.19 + 40, turn / 0.14 + 40]
  const along = (Math.floor(a) + Math.floor(b)) % 2 ? a % 1 : b % 1
  return along < 0.2 ? holes : along > 0.45 && along < 0.88 ? strand : null
})

// Bramble that shut like a door
const briarmour: Creature = {
  id: 'briarmour', size: 1, head: { at: [0, 1.0, 1.0], r: 0.85 },
  build(k, p) {
    const [braced, trusts] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const opened = Math.max(p.cast, p.joy, trusts)
    const bristle = braced * 0.3 - (p.sleep + p.sad + trusts) * 0.3 - p.rest * 0.15
    const swell = 1 + wave(p, 0.014) + p.cast * 0.05 - p.wind * 0.03 + braced * 0.03
    const charge = p.strike * 0.16 - p.wind * 0.12
    const warm = opened ? paint('#ff8fc4', { glow: true }) : p.sleep || p.sad ? paint('#4d2344') : paint(tint('#6b2650', '#e873ac', 0.5 + wave(p, 0.4)), { glow: true })
    k.at({ pos: [0, -lying * 0.12, 0], rot: [0, p.sad * 20, 0] }, () => {
      k.soft(0.12, () => LUMPS.forEach((lump) => k.ball(lump.center, lump.reach.map((v) => v * swell) as V3, basket(lump, warm, opened ? warm : weaveGap))))
      for (const rim of RIMS) k.tube(Array.from({ length: 11 }, (_, i) => onShell(-1.4 + (i * 2.8) / 10, rim, swell * 1.02)), 0.066, 0.066, cane)
      const LANCES = [
        [0, 0, 0.74, 0.11], [1, 0.62, 0.62, 0.1], [2, 0.26, 0.86, 0.115], [2, 0.86, 0.5, 0.09], [3, 0, 0.72, 0.1], [3, 0.55, 0.56, 0.09], [4, 0.3, 0.36, 0.08], [4, 0.85, 0.34, 0.08],
      ] as const
      for (const [row, side, long, radius] of LANCES) for (const flip of side ? [1, -1] : [1]) {
        const root = onShell(side * flip, RIMS[row]!, swell)
        const reach = long * (1 + wave(p, 0.07, row / 5) + p.cast * 0.14 - p.wind * 0.14 + bristle)
        const away = root.map((v, i) => v - HUB[i]!) as V3
        const size = Math.hypot(...away)
        thorn(k, root, [root[0] + (away[0] / size) * reach, root[1] + (away[1] / size) * reach * 0.94 + 0.06, root[2] + (away[2] / size - 0.42 + p.strike * 0.4) * reach], radius)
      }
      k.both((side) => {
        const step = p.strike * 0.16 * side
        // Round shield over the axle
        k.ball([0.95 * swell, 0.62, -0.1], [0.13, 0.34, 0.36], helmet)
        k.ring([0.97 * swell, 0.62, -0.1], 0.33, 0.06, cane, [0, 0, 90])
        thorn(k, [1.0 * swell, 0.64, -0.1], [1.52, 0.72, -0.2 + p.strike * 0.3], 0.1)
        thorn(k, [0.66, 1.08, 0.36], [0.96 - p.strike * 0.2 - p.sleep * 0.16 - p.eat * 0.14, 1.52 - p.strike * 0.45 + p.wind * 0.15, 1.14 + p.strike * 0.2 - p.wind * 0.3 - p.sleep * 0.3 - p.eat * 0.24], 0.13)
        const sunk = lying * 0.12
        k.limb([0.44, 0.42, 0.46], [0.48, 0.15 + sunk, 0.56 + step], 0.2, 0.18, helmet)
        k.limb([0.48, 0.42, -0.66], [0.52, 0.15 + sunk, -0.66 - step], 0.22, 0.19, helmet)
        for (const z of [0.7 + step, -0.5 - step]) for (const x of [-0.11, 0.02, 0.15]) k.ball([0.49 + x, 0.07 + sunk, z], [0.065, 0.07, 0.11], bramblePaw)
        berries(k, [0.8, 1.04, 0.54], 0.85, wave(p, 8, side * 0.2))
        k.plate([[0, 0], [0.14, 0.1], [0.12, 0.3], [0, 0.4], [-0.12, 0.26]], 0.04, leaf, { pos: [0.76, 1.12, 0.52], rot: [-20, 30, -70] })
      })
      // Helm with a visor of thorns
      k.at({ pos: [0, 0.96 + wave(p, 0.015) - p.sleep * 0.12 - braced * 0.08, 0.74 + charge - braced * 0.16 - p.sleep * 0.08], rot: [p.strike * 12 - p.wind * 10 + braced * 16 - trusts * 6, p.view === 'front' ? 8 : -12, 0], scale: 1.2 }, () => {
        k.ball([0, 0.06, 0], [0.5, 0.48, 0.48], helmet)
        k.soft(0.08, () => {
          k.ball([0, -0.16, 0.26], [0.36, 0.2, 0.24], brambleCream)
          k.limb([0, -0.16, 0.36], [0, -0.13, 0.68], 0.2, 0.09, brambleCream)
        })
        k.ball([0, -0.1 + wave(p, 0.014, 0.3), 0.77], [0.1, 0.09, 0.08], brambleNose)
        k.ball([0, 0.08, 0.2], [0.4, 0.23, 0.33], opened ? brambleCream : helmDark)
        k.tube([[-0.42, -0.14, 0.24], [-0.42, 0.12, 0.3], [-0.24, 0.31, 0.38], [0, 0.36, 0.42], [0.24, 0.31, 0.38], [0.42, 0.12, 0.3], [0.42, -0.14, 0.24]], 0.075, 0.075, cane)
        for (const x of [-0.27, -0.09, 0.09, 0.27]) k.cone([x, 0.33 - Math.abs(x) * 0.25, 0.42 - Math.abs(x) * 0.15], [x * (0.95 + opened * 0.3), -0.02 + Math.abs(x) * 0.1 + opened * 0.62 - braced * 0.1, 0.58 - Math.abs(x) * 0.3 + opened * 0.06], 0.07, lance)
        k.both((side) => {
          if (p.blink) k.line([[0.08, 0.06, 0.55], [0.26, 0.08, 0.5]], '#8fbf4a')
          else if (opened) k.eye([0.18, 0.1, 0.5], [0.45, 0.04, 1], [0.11, 0.13], { style: 'bold', iris: '#6a8f2e' })
          else if (p.sad) k.line([[0.08, 0.1, 0.55], [0.18, 0.05, 0.53], [0.27, 0.05, 0.49]], '#8fbf4a')
          else k.eye([0.17, 0.08, 0.52], [0.35, 0, 1], [0.105, 0.09], { style: 'glow', iris: '#9ade4e', white: '#f6ffd0', tilt: 12 })
          k.limb([0.44, 0.0, 0.02], [0.4 + side * 0, -0.3, 0.3], 0.13, 0.05, helmet)
        })
        if (p.eat) k.plate([[0, -0.2], [0.1, -0.1], [0.07, -0.02], [0.13, 0.08], [0.07, 0.14], [0, 0.3], [-0.07, 0.14], [-0.13, 0.08], [-0.07, -0.02], [-0.1, -0.1]], 0.05, nettle, { pos: [0, -0.3 - (1 - p.eat) * 0.06, 0.72], rot: [0, 34, 70] })
        if (trusts) dryWick(k, p)
        k.wear([0, 0.0, 0.06], 0.52, [64, 0, 0])
        k.tube([[0, 0.34, 0.36], [0, 0.56, 0.06], [0, 0.44, -0.3]], 0.07, 0.07, cane)
        k.tube([[0, 0.52, 0.02], [0, 0.78, -0.08], [0.04, 0.94, -0.26], [0.08, 0.9 + wave(p, 0.03), -0.48]], 0.065, 0.045, cane)
        berries(k, [0.08, 0.86 + wave(p, 0.03), -0.5], 0.95, wave(p, 8))
        k.both(() => k.plate([[0, 0], [0.12, 0.1], [0.1, 0.28], [0, 0.36], [-0.1, 0.24]], 0.04, leaf, { pos: [0.02, 0.84, -0.12], rot: [-30, 30, -60] }))
      })
      if (opened) for (const [x, y, z, size] of [[0.72, 1.34, 0.5, 0.26], [-0.66, 1.36, 0.5, 0.24], [0.92, 0.72, 0.56, 0.24], [-0.88, 0.62, 0.62, 0.22]] as const) pinkBlossom(k, [x, y, z], [-16, x * 40, 0], size)
      if (p.rest) pinkBlossom(k, [0.72, 1.34, 0.5], [-16, 29, 0], 0.24)
      if (opened) for (const [row, side, size] of [[1, 0.24, 0.24], [1, -0.3, 0.2], [2, 0.6, 0.24], [2, -0.6, 0.22], [2, 0, 0.2], [3, 0.28, 0.24], [3, -0.32, 0.22], [0, 0.9, 0.22], [4, 0.02, 0.24], [4, 0.6, 0.2], [4, -0.6, 0.22]] as const) {
        const turn = RIMS[row]! + 0.18
        pinkBlossom(k, onShell(side, turn, swell * 1.05), [-90 - (turn * 180) / Math.PI, 0, 0], size)
      }
    })
  },
}

const rayPelt = paint('#eaf2f4', { shade: '#5a62b8' }, ([x, , z]) => (z < 0 && Math.abs(x) < 0.12 ? spar : null))
const milk = paint('#eaf2f4', { shade: '#5a62b8' })
const paleShade = paint('#c9d6ee', { shade: '#5a62b8' })
const spar = paint('#f0c46a')
const frost = paint('#f6fbff', { shade: '#6f8fe0', gloss: 0.3 })
const dawn = paint('#d9b3ee')
const sparkle = paint('#eafff6', { glow: true })
const coral = paint('#e4574f')
const ice = paint('#a9dcf6', { shade: '#5a6fd0', gloss: 0.3 }, ([, y]) => (y > 0.45 ? frost : null))
const deepNight = paint('#3c3f9a', { contrast: 0.7 })
const inkLine = '#3a3a78'

const LIGHT = ['#c9ffdc', '#6cf0a0', '#2bdc8c', '#1cc0a2', '#2496cc', '#4a63e0', '#7a45dc', '#a53fdc', '#c65fee']
const lightBands = LIGHT.map((color) => paint(color, { glow: true }))
const brightBands = LIGHT.map((color) => paint(tint(color, '#f2fff0', 0.32), { glow: true }))

// Colours sink down the cloth while one bright fold travels
const curtain = (p: Pose, fold: number, drop: number) => {
  const bright = Math.sin((p.t - fold * (1 + p.cast)) * TAU) > 0.45
  const bands = p.sleep || p.sad ? dimBands : bright ? brightBands : lightBands
  return paint('#35dc95', { glow: true }, ([, y]) => {
    if (y > -0.07) return frost
    const s = -y / drop + Math.sin(fold * 17) * 0.05
    if (s > 0.95) return frost
    const band = Math.min(LIGHT.length - 1, Math.max(0, Math.floor(s * 0.96 * LIGHT.length )))
    return bands[band]!
  })
}
const edgeAt = (s: number, p: Pose) => 2.2 + Math.sin(s * 2.7) * 0.4 - s ** 4 * 0.5 + s * (p.wind * 0.62 + p.cast * 0.5 - p.strike * 0.2)
const hemAt = (s: number, flow: number) => 1.12 - Math.sin(s * Math.PI * 2.6) * 0.27 - s * 0.24 + Math.sin(flow) * 0.05 - Math.max(0, s - 0.86) * 3.4
const lobe = paint('#f0b94d', {}, ([, y]) => (y > 0.27 ? frost : null))
const FOLDS = 12
const dimBands = LIGHT.map((color) => paint(tint(color, '#34308a', 0.42)))
const stepIce = paint('#cdeafb', { shade: '#5a6fd0', gloss: 0.4 }, ([, y]) => (y < 0 ? ice : null))
// The cold that sifts down makes a stair of it
const ICE_STEPS: V3[] = [[-0.95, 0.16, 0.5], [-0.3, 0.38, 0.66], [0.42, 0.66, 0.74], [1.1, 0.98, 0.66], [1.66, 1.34, 0.44]]
function iceStair(k: Rig, p: Pose) {
  ICE_STEPS.forEach(([x, y, z], i) => k.at({ pos: [x, y + wave(p, 0.025, i * 0.2), z], rot: [0, i * 9 - 18, 0] }, () => {
    k.box([0, 0, 0], [0.32, 0.07, 0.22], 0.03, stepIce)
    for (const [side, long] of [[-0.17, 0.12], [0.02, 0.2], [0.18, 0.1]] as const) k.cone([side, -0.04, 0.06], [side, -0.04 - long, 0.06], 0.05, ice)
  }))
}

const auroray: Creature = {
  id: 'auroray', size: 1, gait: 'drift', head: { at: [0, 2.28, 0.2], r: 0.8 },
  build(k, p) {
    const away = p.view === 'back' ? -1 : 1
    const veiled = p.special === 0.5
    const opened = p.special === 1
    // Draws its curtains round itself like a shawl
    const shawl = (veiled ? 2.5 : 0) + p.sleep * 2.1 + p.sad * 0.9 + p.rest * 0.7
    const sunk = p.sleep * 0.24 + p.sad * 0.16 + p.rest * 0.12 + (opened ? 0.1 : 0)
    if (opened) iceStair(k, p)
    cancelLean(k, p, () => k.at({ pos: [p.strike * 0.2 - (p.wind + p.hurt) * 0.22, wave(p, 0.05) - p.strike * 0.1 - sunk, 0], rot: [p.strike * 8 - p.wind * 7 - p.hurt * 8, 0, wave(p, 1.5, 0.2) + p.strike * 17] }, () => {
      k.both((side) => {
        const sweep = p.strike * (side === 1 ? -0.5 : 0.6) - p.wind * 0.6 + shawl - p.joy * 0.2 + p.walk * wave(p, 0.24)
        const top = (s: number) => edgeAt(s, p) - Math.min(1, s * 2.4) * shawl * 0.34 + s * p.joy * 0.2
        const span = 1.84 - Math.abs(sweep) * 0.42
        const place = (s: number): V2 => [0.18 + s * span * Math.cos(sweep * s), -0.12 + s * span * Math.sin(sweep * s) * 0.8]
        for (let i = 0; i < FOLDS; i++) {
          const s = (i + 0.5) / FOLDS
          const yaw = (sweep * s * -170) / Math.PI
          const flow = (s * 1.7 - p.t + (side === 1 ? 0 : 0.35)) * TAU
          const [x, z] = place(s)
          const [edge, w] = [top(s), i === FOLDS - 1 ? 0.08 : 0.115]
          const drop = edge - hemAt(s, flow) - s * (p.wind * 0.3 + p.cast * 0.1) - (opened ? 0.3 : 0)
          k.plate([[-w, 0.03], [w, 0.0], [w * 0.95, -drop * 0.93], [0, -drop], [-w * 0.95, -drop * 0.93]], 0.03, curtain(p, s, drop), { pos: [x, edge, z + Math.sin(flow) * 0.12 * (0.4 + s)], rot: [-4, yaw + Math.cos(flow) * 34, 0], round: 0.015 })
          if (i < FOLDS - 2 && Math.abs(yaw) < 14) k.plate([[-0.09, -0.06], [0.09, -0.06], [0.09, -drop * 0.88], [-0.09, -drop * 0.88]], 0.02, deepNight, { pos: [x + Math.sin(sweep * s) * 0.17 * away, edge - 0.03, z - Math.cos(sweep * s) * 0.17 * away], rot: [0, yaw, 0] })
        }
        const rim = steps(8).map((s): V3 => [place(s)[0], top(s) + 0.02, place(s)[1]])
        k.tube(rim, 0.095, 0.045, frost)
        for (const [i, long, lean] of [[3, 0.24, 0.2], [4, 0.16, 0.3], [5, 0.34, 0.5], [6, 0.18, 0.7], [7, 0.3, 0.95], [8, 0.3, 1.45]] as const) {
          const [x, y, z] = rim[i]!
          k.cone([x, y - 0.02, z], [x + Math.sin(lean) * long, y + Math.cos(lean) * long, z - 0.04], 0.05 + long * 0.13, ice)
        }
        k.at({ pos: [0.3, 2.44, 0.16], rot: [14 + p.sad * 30 + p.sleep * 30, -8, -22 + wave(p, 5, 0.1) - p.hurt * 16 + p.joy * 14] }, () => k.plate([[-0.12, -0.05], [0.12, -0.05], [0.18, 0.16], [0.13, 0.36], [0.0, 0.42], [-0.05, 0.18]], 0.1, lobe, { round: 0.05 }))
        k.eye([0.22, 2.25, 0.42], [0.35, 0.02, 1], [0.135, 0.17], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#7d68ea', dark: '#2c2560', tilt: -8 })
        if (!p.blink) k.line([[0.08, 2.4, 0.42], [0.18, 2.45, 0.4], [0.3, 2.43, 0.35], [0.38, 2.35, 0.3]], inkLine, [0.35, 0, 1])
        k.ball([0.33, 2.1, 0.36], [0.07, 0.04, 0.04], dawn, [0, 34, 0])
      })
      k.soft(0.18, () => {
        k.ball([0, 2.26, 0.12], [0.5, 0.34, 0.3], rayPelt)
        k.ball([0, 1.86, 0.08], [0.34, 0.42, 0.22], rayPelt)
        k.limb([0, 1.7, 0.06], [0, 0.96, 0], 0.18, 0.08, milk)
        k.both(() => k.limb([0.3, 2.18, 0.02], [0.72, 2.42, -0.06], 0.2, 0.08, milk))
      })
      k.line([[-0.06, 2.06, 0.42], [0, 2.045, 0.43], [0.06, 2.06, 0.42]], inkLine)
      const tail = steps(7).map((t): V3 => [Math.sin(t * 5 - p.t * TAU) * 0.13 * t, 0.98 - t * 0.84, -t * 0.2])
      k.tube(tail, 0.08, 0.03, paleShade)
      k.at({ pos: tail[5]!, rot: [0, 0, wave(p, 14)] }, () => {
        if (k.skin) return paperBow(k)
        k.both(() => k.plate([[0, 0], [0.24, 0.13], [0.2, 0], [0.24, -0.13]], 0.05, coral))
        k.ball([0, 0, 0], 0.075, coral)
      })
      if (k.skin) for (const [i, size] of [[1, 1.1], [3, 1.05]] as const) k.at({ pos: tail[i], rot: [0, 0, wave(p, 12, i * 0.1)], scale: size }, () => paperBow(k))
      k.wear([0, 2.24, 0.12], [0.45, 0.35, 0.32])
      if (p.cast) for (const [x, y, size] of [[-1.35, 0.55, 0.1], [-0.8, 0.25, 0.14], [0.5, 0.35, 0.1], [1.0, 0.1, 0.14], [1.45, 0.7, 0.1]] as V3[]) {
        k.limb([x, y - size, 0.3], [x, y + size, 0.3], 0.028, 0.028, sparkle)
        k.limb([x - size, y, 0.3], [x + size, y, 0.3], 0.028, 0.028, sparkle)
      }
    }))
  },
}

const mossInk = '#241a30'
const tuft = ([x, y, z]: V3, scale: number) => Math.sin(x * scale + z * 3) * Math.sin(z * scale * 1.2 + y * 4) * Math.sin(y * scale + x * 2)
const mossLight = paint('#a3bd55', { grain: 0.12 })
const mossDeep = paint('#557a44', { grain: 0.12 })
const moss = paint('#7f9f4a', { grain: 0.14 }, (u) => { const t = tuft(u, 11); return t > 0.34 ? mossLight : t < -0.36 ? mossDeep : null })
const mossy = (edge: number) => ([x, y, z]: V3) => {
  const drip = Math.sin(x * 6 + z * 4) * 0.12 + Math.sin(x * 13 - z * 9) * 0.06
  return y > edge + drip ? (y > edge + drip + 0.12 ? mossLight : mossDeep) : null
}
const bare = paint('#a3968a', { grain: 0.14 })
const lintel = paint('#a3968a', { grain: 0.14 }, mossy(0.3))
const slate = paint('#6f6878', { grain: 0.12 })
const sand = paint('#c9b195', { grain: 0.12 })
const quartz = paint('#efe2cf', { grain: 0.06, gloss: 0.3 })
const nostril = paint('#5f4038')
const oxFace = paint('#a3968a', { grain: 0.14 }, mossy(0.72))
const hornRoot = paint('#8c8296', { grain: 0.1 })
const whitePetal = paint('#ffffff', { shade: '#7a86c8' })
const petalShade = paint('#dfe4fb', { shade: '#6a74c4' })
const heart = paint('#ffd45e', { glow: true })
const mote = paint('#fff0a8', { glow: true })

// One sign on each stone, brighter when its turn comes
const SIGNS = {
  moon: (x: number, y: number) => Math.hypot(x, y - 0.62) < 0.14 && Math.hypot(x - 0.07, y - 0.67) > 0.115,
  tide: (x: number, y: number) => [0.72, 0.58, 0.44].some((line) => Math.abs(y - line - Math.sin(x * 26) * 0.035) < 0.035) && Math.abs(x) < 0.12,
  none: () => false,
}
const menhir = (color: string, tall: number, heat: number, sign: keyof typeof SIGNS, moist: number) => {
  const mark = paint(heat > 0.5 ? '#fff0a8' : heat > -0.2 ? '#ffc94f' : '#d9973f', { glow: true })
  return paint(color, { grain: 0.12 }, ([x, y, z]) => {
    if (Math.abs(z) > 0.09 && SIGNS[sign](x, y + 1 - tall)) return mark
    const drip = Math.sin(x * 22) * 0.05 + Math.sin(x * 41) * 0.03
    const edge = tall - moist + drip
    return y > edge ? (y > edge + 0.07 ? mossLight : mossDeep) : y < 0.12 + drip ? mossDeep : null
  })
}
const STONE_SHAPES: V2[][] = [
  [[-0.2, 0], [0.2, 0], [0.24, 0.45], [0.17, 0.9], [0.02, 1.02], [-0.15, 0.94], [-0.23, 0.4]],
  [[-0.21, 0], [0.19, 0], [0.22, 0.5], [0.2, 0.96], [-0.18, 1.0], [-0.24, 0.5]],
  [[-0.18, 0], [0.2, 0], [0.25, 0.4], [0.2, 0.82], [0.06, 1.0], [-0.14, 0.86], [-0.21, 0.4]],
]

function whiteBlossom(k: Rig, pos: V3, rot: V3, size: number, open: number) {
  k.at({ pos, rot, scale: size }, () => {
    around(5, (a) => k.at({ rot: [0, 0, a] }, () => k.ball([0, 0.5 + open * 0.14, 0], [0.4 + open * 0.08, 0.46, 0.18], whitePetal, [40 - open * 30, 0, 0])))
    k.ball([0, 0, 0.12], [0.28, 0.28, 0.24], heart)
  })
}

// Heading, height, shape, tilt, sign, moss
const RING = [
  [36, 0.52, 2, 7, 'none', 0.1], [96, 0.84, 0, -6, 'tide', 0.04], [152, 1.16, 1, 0, 'moon', 0.05], [208, 1.16, 1, 0, 'tide', 0.05], [264, 0.84, 1, 3, 'moon', 0.04], [324, 0.6, 2, -8, 'none', 0.14],
] as const

// Opens at the right moment, and that seems to do
function greatBlossom(k: Rig, p: Pose, pos: V3) {
  k.at({ pos, rot: [-24, 6, wave(p, 2)] }, () => {
    around(7, (a) => k.at({ rot: [0, 0, a + 25] }, () => k.ball([0, 0.52, -0.08], [0.27, 0.46, 0.1], petalShade, [-14, 0, 0])))
    around(7, (a) => k.at({ rot: [0, 0, a] }, () => k.ball([0, 0.4, 0.06], [0.23, 0.36, 0.09], whitePetal, [18, 0, 0])))
    k.ball([0, 0, 0.12], [0.2, 0.2, 0.15], heart)
    around(8, (a) => k.at({ rot: [0, 0, a] }, () => k.ball([0, 0.2, 0.2], 0.045, mote)))
  })
}

const mosshenge: Creature = {
  id: 'mosshenge', size: 1, gait: 'drift', head: { at: [0, 1.02, 1.2], r: 1.0 },
  build(k, p) {
    const making = p.special === 0.5
    const opened = p.special === 1
    const breath = 1 + wave(p, 0.045 + p.sleep * 0.02)
    const heave = p.strike * 0.2 - p.wind * 0.08 - p.sleep * 0.1 + p.eat * 0.1
    const small = 1 - (p.sleep + p.eat + p.sad + p.rest) * 0.06 - p.walk * 0.04
    const raise: V3 = [0, (p.eat + p.sad + p.walk) * 0.09, -p.eat * 0.17]
    k.at({ pos: raise, scale: small }, () => {
      steady(k, p, mosshenge.head, () => {
        cancelLean(k, p, () => k.soft(0.2, () => {
          k.ball([0, 0.14, -0.1], [1.42, 0.24 * breath, 1.4], moss)
          k.both(() => k.ball([0.8, 0.22, 0.3], [0.5, 0.26 * breath, 0.5], moss))
          k.ball([0, 0.2, -1.05], [0.7, 0.28 * breath, 0.45], moss)
        }))
        k.soft(0.2, () => {
          k.ball([0, 0.62, -0.25], [1.0, 0.6 * breath, 1.0], moss)
          k.ball([0, 0.72, 0.42], [0.62, 0.5 * breath, 0.5], moss)
        })
        k.both((side) => {
          k.soft(0.1, () => {
            k.ball([0.74, 0.5, -0.66], [0.34, 0.4, 0.46], slate, [-20, 0, 0])
            k.limb([0.9, 0.3, -0.5], [1.0, 0.16, -0.05], 0.2, 0.13, slate)
          })
          k.box([1.0, 0.12, 0.1], [0.15, 0.12, 0.17], 0.06, bare)
          k.ball([0.62, 0.44, 0.66], [0.32, 0.36, 0.4], slate)
          const stomp = side === 1 ? p.wind * 0.22 : 0
          cancelLean(k, p, () => {
            k.limb([0.64, 0.28 + p.strike * -0.04, 0.86 + p.strike * 0.1], [0.42, 0.17 + stomp, 1.38 + p.strike * 0.12 * side], 0.2, 0.17, bare)
            k.box([0.4, 0.15 + stomp, 1.52 + p.strike * 0.12 * side], [0.19, 0.15, 0.16], 0.07, slate)
          })
        })
        k.tube([[0, 0.7, -1.2], [0.2, 0.42, -1.42], [0.5 + wave(p, 0.05), 0.24, -1.44], [0.78 + wave(p, 0.08), 0.26, -1.3]], 0.1, 0.06, slate)
        k.ball([0.84 + wave(p, 0.08), 0.28, -1.28], [0.18, 0.14, 0.14], mossLight)
        const rise = p.cast * 0.2 + p.strike * 0.06 - p.wind * 0.14 - p.sleep * 0.24 - p.sad * 0.2 - p.rest * 0.1 + p.joy * 0.08 - (making ? 0.62 : opened ? 0.42 : 0)
        const spot = (heading: number): V3 => [Math.sin((heading * Math.PI) / 180) * 0.92, 0.92 * breath + rise, -0.34 + Math.cos((heading * Math.PI) / 180) * 0.86]
        RING.forEach(([heading, tall, shape, tilt, sign, moist], i) => {
          const heat = Math.sin((p.t - i / RING.length) * TAU) + p.cast * 1.5 - (p.sleep + p.sad) * 2 + p.special * 2
          const outline = STONE_SHAPES[shape]!.map(([x, y]): V2 => [x, y * tall])
          k.at({ pos: spot(heading), rot: [0, heading, 0] }, () => k.plate(outline, 0.2, menhir(i % 2 ? '#8b8494' : '#a89b8e', tall, heat, sign, moist), { rot: [6 + p.cast * 4, 0, tilt], round: 0.04 }))
        })
        k.box([0, 2.17 * breath + rise + p.cast * 0.1, -1.1], [0.68, 0.12, 0.2], 0.06, lintel, [0, 0, wave(p, 1) - 2])
        // The old cairn still rides along
        const [cx, cy, cz] = spot(264)
        for (const [y, r, stone] of [[0.92, 0.2, sand], [1.1, 0.14, quartz], [1.24, 0.09, sand]] as const) k.ball([cx + wave(p, 0.015, y), cy + y - p.eat * (y - 0.86) * 0.5, cz], [r, r * 0.55, r], stone, [0, 0, y * 20 - 24])
        around(10, (angle, i) => {
          const turn = ((angle + 8) * Math.PI) / 180
          const wide = Math.abs(Math.sin(turn)) > 0.7 && Math.cos(turn) < 0.3 ? 1.2 : 1.06
          whiteBlossom(k, [Math.sin(turn) * wide, 0.72 * breath, -0.28 + Math.cos(turn) * wide], [-34 + (p.sleep + p.sad) * 22, angle + 8, 0], 0.14 + (i % 3) * 0.025 + p.cast * 0.04 - (p.sleep + p.sad) * 0.05 + p.joy * 0.04, 0.6 + wave(p, 0.4, i / 10) + p.cast * 0.6 - (p.sleep + p.sad) * 1.2)
        })
        if (making) k.at({ pos: [0, 1.5 * breath, -0.3], rot: [-10, 0, 8] }, () => around(5, (a) => k.at({ rot: [0, a, 0] }, () => k.ball([0, 0, 0.09], [0.16, 0.5, 0.12], a % 2 ? whitePetal : petalShade, [-6, 0, 0]))))
        if (opened) greatBlossom(k, p, [0, 1.86, -0.24])
        if (p.cast) for (const [x, y, z] of [[0.1, 1.5, 0.1], [-0.35, 1.85, 0], [0.4, 2.15, -0.2], [0.05, 2.75, -0.4], [-0.6, 2.5, -0.2]] as V3[]) k.ball([x, y, z], 0.055, mote)
      })
      const face: { pos: V3; rot: V3 } = { pos: [0, 0.84 + heave + wave(p, 0.02, 0.2), 0.94], rot: [p.strike * 14 - p.wind * 8 + wave(p, 1.5, 0.2), p.view === 'front' ? 8 : -14, p.rest * 8] }
      k.at(face, () => {
        k.box([0, 0.05, 0.2], [0.42, 0.38, 0.36], 0.2, oxFace)
        k.box([0, -0.2, 0.56], [0.33, 0.22, 0.24], 0.15, sand)
        k.soft(0.08, () => { for (const [x, y, z, r] of [[0, 0.42, 0.26, 0.22], [0.22, 0.4, 0.2, 0.17], [-0.22, 0.4, 0.2, 0.17], [0.1, 0.32, 0.48, 0.12], [-0.08, 0.34, 0.5, 0.11]] as const) k.ball([x, y, z], r, moss) })
        const awake = p.strike || p.cast > 0.5 || opened
        k.both(() => {
          k.tube([[0.34, 0.26, 0.08], [0.66, 0.2, 0.1]], 0.18, 0.15, hornRoot)
          k.tube([[0.66, 0.2, 0.1], [0.95, 0.32, 0.18], [1.1, 0.6, 0.26], [1.06, 0.88, 0.32]], 0.15, 0.03, quartz)
          k.ring([0.66, 0.2, 0.1], 0.15, 0.04, sand, [0, 0, 84])
          k.plate([[0, 0.05], [0.2, 0.09], [0.38, -0.02], [0.2, -0.11], [0, -0.06]], 0.07, slate, { pos: [0.4, 0.02, 0.06], rot: [0, 20, -30 + wave(p, 5) - p.hurt * 20 - p.sad * 22 + p.joy * 22 + (opened ? 18 : 0)] })
          if (awake) k.eye([0.27, 0.05, 0.56], [0.45, 0.02, 1], [0.13, 0.13], { style: 'calm', iris: '#ffb52e', tilt: -10 })
          else {
            if (!p.blink) k.eye([0.27, 0.02, 0.57], [0.45, 0.02, 1], [0.08, 0.03], { style: 'glow', iris: '#e8982c', white: '#ffd98a' })
            k.line([[0.11, 0.03, 0.6], [0.18, 0.1, 0.6], [0.33, 0.1, 0.55], [0.43, 0.02, 0.47]], mossInk, [0.45, 0, 1], 2)
          }
          k.ball([0.13, -0.15, 0.79], [0.055, 0.045, 0.03], nostril)
        })
        k.line([[-0.2, -0.29, 0.78], [-0.1, -0.33, 0.8], [0.1, -0.33, 0.8], [0.2, -0.29, 0.78]], mossInk)
        whiteBlossom(k, [0.24, 0.52, 0.4], [-30, 20, 0], 0.15, 0.6)
        if (k.skin) mooringRing(k, [0.42, -0.2, 0.3], [0, 78, 0], 1.1)
        k.wear([0, 0.1, 0.18], [0.44, 0.4, 0.4])
      })
    })
  },
}

export const HIDDEN_A: Creature[] = [buccanotter, blazehart, briarmour, auroray, mosshenge]
