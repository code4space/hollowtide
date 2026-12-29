import type { V3 } from '../../kit/math.ts'
import { along, beats, stride, toward } from '../../kit/poses.ts'
import { paint, tint, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'
import { count, drum, most, plume, scatter, share, TAU, TO_VIEWER, turned, twinkle } from './tools.ts'

const terracotta = paint('#cf7350', { grain: 0.06 })
const terracottaPale = paint('#e8986c', { grain: 0.05 })
const sooty = paint('#3b2b40', { grain: 0.1 })
const inside = paint('#1f1428')
const smoked = paint(tint('#cf7350', '#3b2b40', 0.42), { grain: 0.1 })
const iron = paint('#4a4560', { gloss: 0.4 })
const emberDeep = paint('#ff7a2a', { glow: true })
const ember = paint('#ffc14a', { glow: true })
const claw = paint('#f7ecd0', { gloss: 0.3 })
const coal = paint('#2f2438', { grain: 0.12, gloss: 0.2 })

const smokeOf = (color: string, shade: string) => paint(color, { shade, contrast: 0.85 })
const VIOLET = smokeOf('#b583ee', '#4a2a9c')
const LIME = smokeOf('#c8e860', '#3f8a5c')
const ROSE = smokeOf('#ff93a4', '#a03a8c')
const AMBER = smokeOf('#ffc265', '#b0503c')
const BLUE = smokeOf('#86b4f6', '#3a3a9c')
const CREAM = smokeOf('#f8ecca', '#8a6a7c')
const GREY = smokeOf('#a9a3b8', '#4a4468')
const FRESH = [smokeOf('#ffffff', '#8f9fd0'), smokeOf('#bfdcfa', '#5a78c4')]
// Pink whenever it is not telling the truth. It has never noticed
const smokeOut = (k: Rig, p: Pose, own: Material, i: number, lying = false) => (lying ? ROSE : p.sad ? GREY : k.skin ? FRESH[i % 2]! : own)

const babyBelly = paint('#eef0b4')
const babySkin = paint('#86c25c', { gloss: 0.15 }, ([, y, z]) => (y < -0.35 && z > -0.2 ? babyBelly : null))
const babyPlain = paint('#86c25c', { gloss: 0.15 })
const babyDeep = paint('#5f9a4c')

// Painted by hand, one tile at a time
const tile = paint('#3f7fd4', { gloss: 0.5 }, ([x, , z]) => {
  const across = share((Math.atan2(x, z) / TAU) * 14)
  return across < 0.16 ? tileJoint : Math.abs(across - 0.58) < 0.13 ? tileFlower : null
})
const tileJoint = paint('#f4f4f8')
const tileFlower = paint('#ffd76a')
const copper = paint('#d8834e', { gloss: 0.7, shade: '#5c2050' })
// Keeps the rain out, and shines
const cowl = (k: Rig, size: number) => k.at({ scale: size }, () => {
  for (const heading of [0, 120, 240]) k.at({ rot: [0, heading, 0] }, () => k.limb([0, 0, 0.2], [0, 0.26, 0.2], 0.035, 0.035, copper))
  k.limb([0, 0.28, 0], [0, 0.5, 0], 0.34, 0.06, copper)
  k.ball([0, 0.56, 0], 0.07, copper)
})

// A pot as wide as one hatchling, with some of its roof still on
function pot(k: Rig, peeking = false) {
  drum(k, 0.16, 0.45, 0.6, footing)
  turned(k, [[0.48, 0.55], [1.12, 0.41]], (height) => (height > 0.98 ? smoked : terracotta), 0.045)
  turned(k, [[1.16, 0.46], [1.24, 0.52], [1.36, 0.53]], (height) => (k.skin ? tile : height > 1.27 ? smoked : terracottaPale), 0.05)
  k.ring([0, 1.38, 0], 0.485, 0.055, sooty)
  k.ball([0, 1.37, 0], [0.46, 0.04, 0.46], inside)
  for (const heading of [0, 120, 240]) k.at({ rot: [0, heading, 0] }, () => {
    const wide = peeking && !heading ? 0.24 : 0.17
    k.box([0, 0.84, 0.455], [wide, peeking && !heading ? 0.1 : 0.06, 0.05], 0.04, inside, [-10, 0, 0])
    k.box([0, 0.96, 0.47], [wide + 0.04, 0.03, 0.08], 0.02, terracottaPale, [18, 0, 0])
  })
}

const joints = paint('#eac8a8')
// Two courses of the chimney it came with
const footing = paint('#c2513c', { grain: 0.08 }, ([x, y, z]) => {
  const row = (z + 1) / 0.145
  const across = (Math.atan2(x, y) / TAU) * 11 + (Math.floor(row) % 2) * 0.5 + 20
  return share(row) < 0.22 || share(across) < 0.13 ? joints : null
})

// Two eyes, and whatever else dares to come out
function hatchling(k: Rig, p: Pose, gape: number) {
  k.soft(0.09, () => {
    k.ball([0, 0, 0], [0.35, 0.27, 0.33], babySkin)
    k.ball([0, -0.05, 0.34], [0.26, 0.13, 0.32], babySkin)
    k.both(() => k.ball([0.2, 0.2, 0.1], [0.155, 0.16, 0.15], babyPlain))
    k.both(() => k.ball([0.1, 0.05, 0.6], [0.075, 0.06, 0.06], babyPlain))
  })
  if (gape) k.at({ pos: [0, -0.14, 0.08], rot: [gape * 26, 0, 0] }, () => {
    k.ball([0, 0, 0.26], [0.22, 0.08, 0.3], babyBelly)
    k.ball([0, 0.05, 0.26], [0.17, 0.05, 0.25], emberDeep)
  })
  else k.line([[-0.24, -0.09, 0.42], [-0.12, -0.11, 0.62], [0, -0.1, 0.67], [0.12, -0.11, 0.62], [0.25, -0.08, 0.4]], '#2c4a34')
  k.both(() => {
    k.eye([0.21, 0.23, 0.235], [0.3, 0.12, 1], [0.13, 0.145], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#f2b632', dark: '#241430', look: [0, p.sad * -0.6] })
    k.cone([0.13, -0.1, 0.58], [0.135, -0.19, 0.6], 0.035, claw)
  })
  k.ball([0.0, 0.31, -0.1], [0.05, 0.05, 0.06], babyDeep)
  k.ball([0.0, 0.25, -0.24], [0.05, 0.06, 0.06], babyDeep)
  if (k.skin) k.at({ pos: [0.02, 0.3, -0.12], rot: [-12, 0, -14 + wave(p, 2, 0.3)] }, () => cowl(k, 0.8))
}

// A hatchling that found a chimney pot and kept it
const chimlet: Creature = {
  id: 'chimlet', size: 0.82, gait: 'hop', head: { at: [0, 1.56, 0.16], r: 0.76 }, life: { nod: 0 },
  build(k, p) {
    const [hides, pops] = beats(p)
    k.both((side) => {
      k.limb([0.24, 0.32, 0.06], [0.28, 0.13, 0.26], 0.14, 0.12, babyPlain)
      for (const toe of [-0.09, 0, 0.09]) k.cone([0.28 + toe, 0.09, 0.32], [0.29 + toe * 1.3, 0.04, 0.5], 0.05, claw)
      if (side > 0) k.ball([0, 0.3, 0], [0.4, 0.2, 0.4], babyPlain)
    })
    const lean = wave(p, 2) - p.rest * 15 + p.hurt * 9 + p.joy * wave(p, 7)
    const out = wave(p, 0.045, 0.1) - p.wind * 0.22 + p.strike * 0.12 + p.cast * 0.16 - p.hurt * 0.24 - p.sleep * 0.3 - p.sad * 0.17 + p.joy * 0.24 - hides * 0.62 + pops * 0.46 - p.rest * 0.04
    k.at({ pos: [0, p.rest * 0.03 + p.joy * 0.08 - hides * 0.05, 0], rot: [0, 0, lean], scale: [1, 1 - hides * 0.07 + pops * 0.03, 1] }, () => {
      const wag = wave(p, 0.08, 0.2) + p.joy * wave(p, 0.12)
      const tail: V3[] = [[0, 0.4, -0.46], [0.1, 0.24, -0.78], [0.4 + wag, 0.26, -0.98], [0.66 + wag, 0.5, -0.96]]
      k.tube(tail, 0.17, 0.07, babyPlain)
      k.ball([0.7 + wag, 0.58, -0.95], 0.085, emberDeep)
      pot(k, hides > 0)
      // The pot has more of a neck than it does
      k.wear([0, 1.1, 0], [0.44, 0.36, 0.44])
      if (hides) for (const x of [-0.11, 0.11]) k.eye([x, 0.84, 0.51], [0, 0.1, 1], [0.075, 0.085], { style: 'bold', iris: '#f2b632', dark: '#241430' })
      const smoking = p.sleep ? 0.6 : hides ? 0.35 : p.wind ? 0.5 : p.sad ? 0.7 : 1 + p.cast * 0.5 + p.joy * 0.2
      if (!pops) plume(k, p, [0.02, 1.5 + Math.max(0, out) * 0.6, -0.26], { look: smokeOut(k, p, VIOLET, 0, hides > 0), size: 0.2 * smoking, tall: (0.98 - Math.max(0, out)) * Math.min(1.1, smoking), drift: p.sad ? 0.3 : 0.14 })
      if (pops) poppedCloud(k)
      const sunk = Math.min(0, out + 0.05)
      // Nose up when it sinks, or it would stick in the pot
      if (!hides) k.at({ pos: [0, 1.52 + out, 0.04 + p.strike * 0.16 + sunk * 0.6], rot: [p.strike * 16 - p.cast * 16 - p.joy * 10 - pops * 14 + p.eat * 14 + sunk * 90 + wave(p, 2, 0.2), p.view === 'front' ? 6 : 0, 0] }, () =>
        hatchling(k, p, p.strike * 1.1 + p.cast * 0.7 + p.joy * 0.8 + pops + (p.eat && p.eat < 1 ? 0.7 : 0)))
      if (p.eat) k.ball([0.02, 1.36 - (p.eat - 1) * 0.12, 0.76], [0.13, 0.1, 0.1], coal, [20, 30, 0])
      const reach = most(p.joy, pops, p.cast * 0.6)
      if (!hides) k.both((side) => {
        const hand = toward([0.33, 1.52 + Math.min(0, out) * 0.25, 0.42], [reach, [0.7, 1.86 + wave(p, 0.08, side * 0.2), 0.3]], [p.hurt, [0.32, 1.44, 0.4]])
        k.limb([0.24, 1.4 + reach * 0.2, 0.18], hand, 0.075, 0.07, babyPlain)
        k.ball(hand, [0.1, 0.075, 0.09], babyPlain)
        for (const finger of [-0.06, 0, 0.06]) k.ball([hand[0] + finger, hand[1] - 0.03 + reach * 0.1, hand[2] + 0.07 - reach * 0.03], [0.03, 0.045, 0.035], claw)
      })
      if (p.strike) {
        const cough = smokeOut(k, p, VIOLET, 1)
        k.soft(0.08, () => {
          k.ball([0, 1.42, 1.1 + p.strike * 0.12], 0.17 + p.strike * 0.08, cough)
          k.ball([0.14, 1.52, 0.98 + p.strike * 0.1], 0.13 + p.strike * 0.05, cough)
          k.ball([-0.15, 1.36, 1.0 + p.strike * 0.1], 0.13, cough)
        })
        twinkle(k, [0.04, 1.44, 1.42 + p.strike * 0.08], 0.2, ember, 20)
      }
    })
  },
}
const poppedCloud = (k: Rig) => {
  for (const [look, x, y, z, r] of [[VIOLET, -0.62, 1.66, -0.2, 0.26], [BLUE, -0.36, 2.0, -0.42, 0.25], [AMBER, 0.02, 2.2, -0.5, 0.24], [LIME, 0.4, 2.02, -0.42, 0.25], [CREAM, 0.66, 1.68, -0.2, 0.26]] as const) k.soft(0.12, () => {
    const own = k.skin ? FRESH[Math.round(y * 9) % 2]! : look
    k.ball([x, y, z], r, own)
    k.ball([x * 1.22, y + 0.12, z], r * 0.6, own)
  })
}

const hideBelly = paint('#d9e2a0')
const freckle = paint('#2c4640')
const drawnFreckle = paint('#2a3f8c')
const FRECKLES: V3[] = [[0.6, 0.45, 0.5], [0.78, 0.2, 0.25], [0.7, 0.35, -0.2], [-0.62, 0.5, 0.45], [-0.8, 0.25, 0.1], [0.85, -0.05, 0.4], [0.5, 0.62, -0.45], [-0.72, 0.4, -0.4], [0.86, 0.1, -0.5]]
const hide = paint('#4f9468', { gloss: 0.12 }, ([x, y, z]) => (y < -0.42 ? hideBelly : FRECKLES.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.14) ? freckle : null))
const hidePlain = paint('#4f9468', { gloss: 0.12 })
const tailHide = paint('#4f9468', { gloss: 0.12 }, ([, y]) => (share(y * 2) < 0.2 ? freckle : null))
const ribbon = paint('#8f5fe0', { gloss: 0.3 })
const slate = paint('#5b6a94', { gloss: 0.2 })
const slateDark = paint('#465079', { gloss: 0.15 })
const mortar = paint('#e6c1a0')
const brickDark = paint('#98392f')

// Courses of brick on an upright box
const bricked = (color: string, half: V3) => paint(color, { grain: 0.08 }, ([x, y, z]) => {
  if (Math.abs(y) > 0.98) return null
  const row = (y + 1) * half[1] / 0.13
  const across = (Math.abs(x) > Math.abs(z) ? z * half[2] : x * half[0]) + (Math.floor(row) % 2) * 0.1 + 5
  if (share(row) < 0.24 || share(across / 0.2) < 0.18) return mortar
  return scatter(Math.floor(row), Math.floor(across / 0.2)) > 0.72 ? brickDark : null
})
const BRICK = '#c2513c'
const stack = (k: Rig, tall: number, wide = 0.17) => {
  k.box([0, tall / 2, 0], [wide, tall / 2, wide], 0.02, bricked(BRICK, [wide, tall / 2, wide]))
  k.box([0, tall, 0], [wide + 0.05, 0.05, wide + 0.05], 0.02, terracottaPale)
}
const smallPot = (k: Rig, at: V3, size: number) => k.at({ pos: at, scale: size }, () => {
  turned(k, [[0, 0.17], [0.3, 0.13], [0.36, 0.18]], terracotta, 0.09)
  k.ball([0, 0.39, 0], [0.13, 0.03, 0.13], inside)
})
const stovepipe = (k: Rig) => {
  drum(k, 0, 0.72, 0.115, iron, 14)
  drum(k, 0.28, 0.34, 0.135, sooty, 14)
  drum(k, 0.68, 0.74, 0.14, sooty, 14)
  for (const x of [-0.09, 0.09]) k.limb([x, 0.74, 0], [x, 0.86, 0], 0.025, 0.025, iron)
  k.limb([0, 0.88, 0], [0, 1.0, 0], 0.2, 0.03, iron)
}
interface Flue { at: V3; lean: V3; smoke: Material; mouth: number; build: (k: Rig) => void }
const FLUES: Flue[] = [
  { at: [0, 0.92, 0.42], lean: [3, 0, 3], smoke: LIME, mouth: 0.78, build: (k) => { stack(k, 0.44); smallPot(k, [0, 0.46, 0], 0.95) } },
  { at: [0, 0.94, -0.03], lean: [-2, 0, -2], smoke: BLUE, mouth: 1.02, build: (k) => { stack(k, 0.7, 0.19); k.both(() => smallPot(k, [0.1, 0.73, 0], 0.72)) } },
  { at: [0, 0.92, -0.48], lean: [-7, 0, 4], smoke: CREAM, mouth: 0.96, build: stovepipe },
  { at: [0, 0.84, -0.9], lean: [-15, 0, -3], smoke: AMBER, mouth: 0.6, build: (k) => { stack(k, 0.3, 0.15); smallPot(k, [0, 0.32, 0], 0.8) } },
]

function flues(k: Rig, p: Pose, puff: number) {
  FLUES.forEach(({ at, lean, smoke, mouth, build }, i) => {
    const rattle = p.hurt * (i % 2 ? 9 : -11) + (1.6 + p.joy * 4) * wave(p, 1, i * 0.25)
    k.at({ pos: at, rot: [lean[0], 0, lean[2] + rattle] }, () => {
      build(k)
      if (k.skin && i !== 2) k.at({ pos: [0, mouth - 0.06, 0] }, () => cowl(k, 0.72))
      const look = smokeOut(k, p, smoke, i, p.special > 0)
      if (p.special === 1) return k.ring([0, mouth + 0.36, 0], 0.17, 0.08, look, [90, TO_VIEWER + 24, 0])
      const above = k.skin && i !== 2 ? 0.3 : 0
      plume(k, p, [0, mouth + above, 0], { look, size: 0.17 * puff, tall: (0.74 - above * 0.7) * Math.min(1.2, puff), delay: i * 0.27, drift: 0.08 })
    })
  })
}

// Its back is a roof
function roof(k: Rig) {
  for (const [row, heading] of [24, 60].entries()) for (const i of count(6 - row)) {
    const angle = (heading * Math.PI) / 180
    const z = 0.74 - i * 0.31 - row * 0.155
    const swell = 1 - Math.max(0, Math.abs(z) - 0.5) * 0.35
    k.both(() => k.box([Math.sin(angle) * 0.53 * swell, 0.64 + Math.cos(angle) * 0.39 * swell, z], [0.17, 0.03, 0.17], 0.02, (i + row) % 2 ? slate : slateDark, [-7, 0, -heading]))
  }
  for (const i of count(6)) k.box([0, 1.01 - Math.abs(i - 2) * 0.012, 0.78 - i * 0.32], [0.06, 0.05, 0.13], 0.03, terracotta)
}

const FEET = [{ z: 0.62, late: 0 }, { z: -0.62, late: 0.5 }]
const shortLegs = (k: Rig, p: Pose, low: number) => k.both((side) => {
  for (const { z, late } of FEET) {
    const [swing, lift] = stride(p, late + (side > 0 ? 0 : 0.5))
    const foot: V3 = [0.68 + low * 0.14, 0.09 + lift * 0.14, z + 0.14 + swing * 0.2 + (z > 0 ? p.strike * 0.12 : 0)]
    k.tube([[0.36, 0.54 - low, z], [0.68 + low * 0.1, 0.38 - low * 0.5 + lift * 0.1, z - 0.02 + swing * 0.08], foot], 0.17, 0.12, hidePlain)
    for (const toe of [-0.1, 0, 0.1]) k.cone([foot[0] + toe, foot[1] - 0.02, foot[2] + 0.08], [foot[0] + toe * 1.4, foot[1] - 0.05, foot[2] + 0.27], 0.055, claw)
  }
})

function longHead(k: Rig, p: Pose, gape: number, raised: number) {
  k.soft(0.1, () => {
    k.ball([0, 0, 0], [0.4, 0.29, 0.38], hide)
    k.at({ pos: [0, 0, 0], scale: [1, 0.52, 1] }, () => k.limb([0, -0.02, 0.2], [0, -0.08, 0.92], 0.31, 0.21, hidePlain))
    k.both(() => k.ball([0.11, 0.09, 1.0], [0.09, 0.075, 0.09], hidePlain))
    k.both(() => k.ball([0.21, 0.23, 0.08], [0.16, 0.16, 0.16], hidePlain))
  })
  k.at({ pos: [0, -0.12, 0.06], rot: [gape * 30, 0, 0] }, () => {
    k.at({ scale: [1, 0.4, 1] }, () => k.limb([0, -0.12, 0.12], [0, -0.1, 0.86], 0.29, 0.18, hideBelly))
    if (gape > 0.2) k.at({ scale: [1, 0.3, 1] }, () => k.limb([0, 0.18, 0.1], [0, 0.18, 0.78], 0.21, 0.13, emberDeep))
    k.both(() => { for (const z of [0.42, 0.62, 0.8]) k.cone([0.25 - z * 0.09, 0.04, z], [0.26 - z * 0.09, 0.16, z + 0.01], 0.045, ember) })
  })
  k.both(() => {
    for (const z of [0.34, 0.52, 0.7, 0.88]) k.cone([0.32 - z * 0.11, -0.09, z], [0.33 - z * 0.11, -0.23, z + 0.01], 0.05, ember)
    k.eye([0.25, 0.26, 0.2], [0.62, 0.1, 1], [0.125, 0.13], { style: p.sad ? 'calm' : p.rest ? 'sleepy' : 'sly', iris: '#ffb52e', dark: '#1d1a2c', look: [0, p.sad * -0.5] })
    k.ball([0.12, 0.13, 1.08], [0.035, 0.03, 0.03], inside)
    if (!k.skin) k.ball([0.33, 0.04, 0.3], [0.08, 0.06, 0.07], freckle)
    // Scrubbed off, and drawn back in
    else for (const [y, z] of [[0.05, 0.34], [0.0, 0.5], [0.1, 0.5]] as const) k.ball([0.36 - (z - 0.3) * 0.36, y, z], 0.035, drawnFreckle)
  })
  k.wear([0, 0, -0.24], 0.43, [80, 0, 0])
  // The pot it hatched in. Its own smoke lifts it to greet you
  if (raised) k.soft(0.06, () => {
    for (const i of count(4)) k.ball([Math.sin(i * 2.4) * 0.06, 0.32 + (i / 3) * raised, -0.1 + Math.cos(i * 2.4) * 0.04], 0.15, ROSE)
  })
  k.at({ pos: [0, 0.2 + raised, -0.1], rot: [-8 - raised * 14, 0, -9 + wave(p, 2, 0.2) + p.hurt * 14 - raised * 22], scale: 0.38 }, () => {
    pot(k)
    k.ring([0, 1.08, 0], 0.46, 0.09, ribbon)
    k.both(() => k.plate([[0, 0], [0.24, 0.16], [0.24, -0.14]], 0.07, ribbon, { pos: [0.42, 1.1, 0.24], rot: [0, -30, 0], round: 0.03 }))
    if (!raised) plume(k, p, [0, 1.42, 0], { look: smokeOut(k, p, VIOLET, 1), size: 0.42, tall: 1.7, delay: 0.5 })
  })
}

const TAIL: V3[] = [[0, 0.58, -0.86], [0, 0.42, -1.24], [0.16, 0.3, -1.56], [0.5, 0.26, -1.7], [0.84, 0.36, -1.62]]
const TAIL_UP: V3[] = [[0, 0.6, -0.86], [0, 0.6, -1.26], [0.1, 0.74, -1.58], [0.3, 1.0, -1.72], [0.56, 1.24, -1.66]]
// Long, low, polite, and on fire in several places
const fumigator: Creature = {
  id: 'fumigator', size: 1, gait: 'drift', head: { at: [-0.35, 0.95, 1.2], r: 0.86 }, life: { nod: 0 },
  build(k, p) {
    const [lifts, bows] = beats(p)
    const lying = most(p.sleep, p.rest)
    const low = lying * 0.2 + p.wind * 0.08 + p.sad * 0.06 + bows * 0.08
    k.at({ rot: [0, -24, 0] }, () => {
      shortLegs(k, p, low)
      k.at({ pos: [0, -low, p.strike * 0.16 - p.wind * 0.14] }, () => {
        k.soft(0.2, () => {
          k.ball([0, 0.64, 0.36], [0.52, 0.37, 0.56], hide)
          k.ball([0, 0.64, -0.36], [0.52, 0.37, 0.6], hide)
          k.limb([0, 0.62, 0.7], [0, 0.66 - p.sad * 0.1, 1.0], 0.36, 0.3, hidePlain)
        })
        const wag = wave(p, 0.05, 0.1) + p.joy * wave(p, 0.12)
        const tail = along(TAIL, [most(p.wind, p.cast * 0.7, p.joy * 0.8), TAIL_UP]).map(([x, y, z], i): V3 => [x + wag * i, y + p.strike * i * 0.05, z])
        k.tube(tail, 0.33, 0.1, tailHide)
        poker(k, p, tail.at(-1)!)
        roof(k)
        flues(k, p, p.sleep ? 0.55 : p.wind ? 0.6 : p.rest ? 0.8 : p.sad ? 0.7 : 1 + p.cast * 0.45 + p.joy * 0.2)
        const turn = p.view === 'front' ? 20 : -4
        k.at({ pos: [0, 0.72 - p.sleep * 0.22 - p.sad * 0.18 - p.eat * 0.14 + p.joy * 0.08, 1.06], rot: [wave(p, 2, 0.15) - p.wind * 8 - p.cast * 16 - p.strike * 18 + p.eat * 12 + p.sad * 12 - p.joy * 12 + bows * 22 + lifts * 6, turn + p.rest * 14, p.rest * 10 + p.hurt * 10] }, () => {
          longHead(k, p, p.strike * 1.05 + p.cast * 0.75 + p.joy * 0.4 + (p.eat && p.eat < 1 ? 0.8 : 0.12) * (1 - p.sleep) - p.wind * 0.12, lifts * 0.3 + bows * 0.62)
          if (p.eat) k.ball([0, -0.2, 1.02], [0.16, 0.12, 0.13], coal, [0, 30, 20])
        })
        if (p.strike) twinkle(k, [-0.1, 0.62, 2.16], 0.22 + p.strike * 0.12, ember, 24)
      })
    })
  },
}
// Hot at the end, like any good poker
function poker(k: Rig, p: Pose, [x, y, z]: V3) {
  k.tube([[x - 0.06, y - 0.02, z], [x + 0.22, y + 0.16, z + 0.02], [x + 0.36, y + 0.42, z + 0.03]], 0.06, 0.05, iron)
  k.tube([[x + 0.36, y + 0.42, z + 0.03], [x + 0.38, y + 0.58, z + 0.03]], 0.06, 0.045, emberDeep)
  k.cone([x + 0.35, y + 0.42, z + 0.03], [x + 0.18, y + 0.5, z + 0.03], 0.05, emberDeep)
  if (p.cast || p.wind) twinkle(k, [x + 0.38, y + 0.62, z + 0.05], 0.2, ember)
}

export const GATORS: Creature[] = [chimlet, fumigator]
