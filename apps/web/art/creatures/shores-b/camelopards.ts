import { clamp, mix, type V2, type V3 } from '../../kit/math.ts'
import { beats, toward } from '../../kit/poses.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'
import { besides, charted, count, drum, most, plume, share, TAU, turned, twinkle } from './tools.ts'

const cream = paint('#f6e3b6')
const creamPale = paint('#fff4d8')
const night = paint('#2c3a78')
const starDot = paint('#ffe07a', { glow: true })
const hoof = paint('#232a56', { gloss: 0.4 })
const brass = paint('#d9983c', { gloss: 0.5, shade: '#5c1f45' })
const brassDeep = paint('#b06f2e', { gloss: 0.4, shade: '#4a1a45' })
const brassRim = paint('#ffd36b', { gloss: 0.7, shade: '#7a3040' })
const dark = paint('#1a1838')
const breeze = paint('#74bdea')
const breezePale = paint('#c9eefb')
const lightPale = paint('#fff3b8', { glow: true })
const engraved = (base: Material) => paint(base.color, base.look, ([x, y, z]) => {
  const around = share((Math.atan2(x, y) / TAU) * 14)
  return Math.abs(z) < 0.035 && around < 0.4 ? dark : null
})

const [ruby, honey, jade, azure] = [paint('#ff5a7a'), paint('#ffc23c'), paint('#2fc49a'), paint('#4a8cf0')]
const PRISM = [ruby, honey, jade, azure]
interface Pelts { coat: Material; small: Material; calf: Material }
const peltsOf = (patches: Material[]): Pelts => ({ coat: charted(cream, patches, starDot, 3, 0.95, 0.2), small: charted(cream, patches, starDot, 4, 2.2, 0.18), calf: charted(cream, patches, starDot, 3, 1.05, 0.34) })
const [NIGHT_PELTS, PRISM_PELTS] = [peltsOf([night]), peltsOf(PRISM)]
const pelts = (k: Rig) => (k.skin ? PRISM_PELTS : NIGHT_PELTS)
// Paper from the toy maker, all lozenges
const printed = (turn: number) => paint('#fff0c8', { gloss: 0.3 }, ([x, y, z]) => {
  const around = (Math.atan2(x, y) / TAU) * 8
  const [right, left] = [share(around + z * 5) < 0.5, share(around - z * 5) < 0.5]
  return right === left ? PRISM[(turn + (right ? 0 : 1)) % 4]! : null
})
const PRINTS = count(4).map(printed)
const legPelt = paint(cream.color, {}, ([, y]) => (y < 0.3 ? night : null))

interface Draw { radius: number; look: Material; least: number; most: number }
// Each tube slides out of the one below it
function spyglass(k: Rig, p: Pose, draws: Draw[], reach: number, kink: number, head: () => void, streams = false) {
  const section = (i: number) => {
    const draw = draws[i]
    if (!draw) return head()
    const out = mix(draw.least, draw.most, reach) + wave(p, 0.022, i * 0.16)
    drum(k, -0.08, out, draw.radius, k.skin ? PRINTS[i % 4]! : draw.look)
    drum(k, out - 0.045, out + 0.045, draw.radius + 0.04, brassRim)
    if (streams) lock(k, p, [0, out - 0.02, -draw.radius + 0.06], i, reach)
    k.at({ pos: [0, out, 0], rot: [kink * (i % 2 ? -7 : 4), 0, kink * (i % 2 ? 9 : -9)] }, () => section(i + 1))
  }
  section(0)
}
const TUFT: V2[] = [[0, -0.12], [0.16, -0.08], [0.4, -0.02], [0.72, 0.1], [0.44, 0.1], [0.54, 0.26], [0.24, 0.17], [0, 0.16]]
// A lock of mane on every ring, always in some wind
function lock(k: Rig, p: Pose, at: V3, i: number, reach: number) {
  const long = (0.92 + i * 0.15) * mix(0.6, 1, clamp(reach))
  const steps = 7
  const [upper, lower]: [V2[], V2[]] = [[], []]
  for (const s of count(steps)) {
    const t = s / (steps - 1)
    const bend = t ** 1.6 * 0.24 + Math.sin(t * 4 - p.t * TAU + i * 0.9) * 0.07 * t
    const wide = 0.2 * (1 - t) ** 0.7 + 0.012
    upper.push([t * long, bend + wide])
    lower.push([t * long, bend - wide])
  }
  const droop = -14 - p.sad * 50 - (p.sleep + p.rest * 0.4) * 30 - p.strike * 34 - p.eat * 62 + p.cast * 8 + p.joy * 8
  k.plate([...upper, ...lower.reverse()], 0.09, paint(breeze.color, {}, ([x]) => (x > long * 0.62 ? breezePale : null)), { pos: at, rot: [0, 90, droop], round: 0.025 })
}

interface Limb { hip: V3; knee: V3; ankle: V3; folded: [hip: V3, knee: V3, ankle: V3] }
function hoofed(k: Rig, { hip, knee, ankle, folded }: Limb, lying: number, thick: number) {
  const [top, middle, end] = [toward(hip, [lying, folded[0]]), toward(knee, [lying, folded[1]]), toward(ankle, [lying, folded[2]])]
  k.limb(top, middle, thick * 1.7, thick, legPelt)
  k.limb(middle, end, thick, thick * 0.85, cream)
  k.ball(middle, thick * 1.35, brass)
  k.limb(end, [end[0], end[1] - 0.1 * (1 - lying), end[2] + 0.03 + lying * 0.1], thick * 1.05, thick * 1.3, hoof)
}

const EAR = smooth([[0, 0], [0.16, 0.1], [0.4, 0.08], [0.62, -0.06], [0.42, -0.14], [0.16, -0.12]], 3)
const ear = (k: Rig, size: number) => k.at({ scale: size }, () => {
  k.plate(EAR, 0.07, cream, { round: 0.03 })
  k.plate(EAR.map(([x, y]): V2 => [x * 0.72 + 0.06, y * 0.55]), 0.04, breeze, { pos: [0, 0, 0.05], round: 0.01 })
})

const glint = paint('#ffffff', { glow: true })
const iris = paint('#36b8d8', { glow: true })
const irisPale = paint('#9df0f4', { glow: true })
const irisGold = paint('#ffd86b', { glow: true })
// A leaping calf, in seven stars
const CALF: V2[] = [[-0.62, -0.16], [-0.36, 0.02], [-0.42, -0.5], [-0.36, 0.02], [0.14, 0.1], [0.4, -0.36], [0.14, 0.1], [0.26, 0.56], [0.6, 0.48]]
const inTheSky = (x: number, y: number) => {
  if (CALF.some(([a, b], i) => Math.abs(x - a) ** 0.7 + Math.abs(y - b) ** 0.7 < (i % 3 ? 0.34 : 0.42))) return starDot
  return CALF.slice(1).some((to, i) => besides(x, y, CALF[i]!, to)[0] < 0.05) ? irisPale : null
}
const SHARDS = ['#ff6a8a', '#ffd84f', '#46dcae', '#62a6ff', '#fff6e0'].map((color) => paint(color, { glow: true }))
// The same three shards, six times over
const tumbled = (x: number, y: number, t: number) => {
  const wedge = Math.abs(share((Math.atan2(x, y) / TAU) * 6 + t) - 0.5)
  return SHARDS[Math.floor(Math.hypot(x, y) * 6 + wedge * 5) % SHARDS.length]!
}
const SHARD: V2[] = [[-0.12, 0], [0.12, 0], [0, 0.22]]
const crownOfShards = (k: Rig, radius: number, at: V3) => k.at({ pos: at }, () => {
  for (const i of count(12)) k.at({ rot: [0, 0, i * 30] }, () => k.plate(SHARD, 0.07, PRISM[i % 4]!, { pos: [0, radius, 0], round: 0.02 }))
})
// Blades closed, a great clear eye, or the night it is looking at
const glassOf = (p: Pose, [lookX, lookY]: V2, stop: number, prism: boolean) => paint('#1f2a63', { gloss: 0.5 }, ([x, y]) => {
  const reach = Math.hypot(x, y)
  if (reach > 0.95) return dark
  if (p.special === 1) return inTheSky(x, y)
  if (p.blink) return reach < 0.14 ? dark : Math.floor(share(Math.atan2(x, y) / TAU + reach * 0.16) * 6) % 2 ? brassDeep : brass
  if (Math.hypot(x + 0.36, y - 0.42) < 0.17 || Math.hypot(x - 0.34, y + 0.36) < 0.08) return glint
  const [u, v] = [x - lookX, y - lookY]
  const eye = Math.hypot(u, v)
  if (eye < stop) return dark
  if (eye < stop + 0.09) return irisGold
  if (prism) return tumbled(u, v, p.t)
  if (eye < 0.74) return share((Math.atan2(u, v) / TAU) * 9 + p.t) < 0.28 && eye > stop + 0.2 ? irisPale : iris
  return null
})

const LID = (edge: number): V2[] => {
  const from = Math.asin(Math.max(-0.98, Math.min(0.98, edge / 0.42)))
  return count(13).map((i) => {
    const angle = mix(from, Math.PI - from, i / 12)
    return [Math.cos(angle) * 0.42, Math.sin(angle) * 0.42]
  })
}

interface Face { look: V2; stop: number; lid: number; tilt: number; focus: number }
const face = (p: Pose): Face => {
  const [aims, shows] = beats(p)
  return {
    look: [wave(p, 0.05, 0.2), p.rest * -0.12 - p.sad * 0.2 + p.joy * 0.1],
    stop: 0.3 + wave(p, 0.035, 0.1) - p.wind * 0.12 - p.strike * 0.1 + p.cast * 0.12 + p.joy * 0.08 - aims * 0.12,
    lid: 0.3 - p.wind * 0.18 - p.strike * 0.16 - p.sad * 0.2 - p.rest * 0.24 + p.cast * 0.2 + p.joy * 0.14 + shows * 0.2,
    tilt: p.wind * 14 + p.strike * 14 - p.sad * 16,
    focus: p.t * 40 + p.wind * 60 - p.strike * 50 + p.cast * 90 + aims * 50,
  }
}

function lensHead(k: Rig, p: Pose) {
  const { look, stop, lid, tilt, focus } = face(p)
  k.at({ rot: [90, 0, 0] }, () => {
    drum(k, -0.34, 0.1, 0.33, pelts(k).small)
    drum(k, -0.42, -0.3, 0.27, brassRim)
    drum(k, -0.56, -0.4, 0.17, brassDeep)
    drum(k, -0.6, -0.55, 0.2, brassRim)
    k.at({ rot: [0, focus, 0] }, () => {
      drum(k, 0.08, 0.26, 0.37, brass)
      for (const i of count(14)) k.at({ rot: [0, (i * 360) / 14, 0] }, () => k.box([0, 0.17, 0.38], [0.035, 0.075, 0.03], 0.01, brassDeep))
    })
    turned(k, [[0.26, 0.37], [0.36, 0.43], [0.46, 0.5]], brass)
    k.ring([0, 0.48, 0], 0.47, 0.055, brassRim)
  })
  k.ball([0, 0, 0.42], [0.45, 0.45, 0.12], glassOf(p, look, stop, k.skin))
  if (k.skin) crownOfShards(k, 0.49, [0, 0, 0.44])
  if (lid < 0.42 && !p.blink) k.at({ pos: [0, 0, 0.53], rot: [0, 0, -tilt] }, () => k.plate(LID(lid), 0.05, brassDeep, { round: 0.02 }))
  k.soft(0.1, () => {
    k.ball([0, -0.4, 0.12], [0.22, 0.16, 0.26], cream)
    k.ball([0, -0.45, 0.36], [0.22, 0.14, 0.17], creamPale)
  })
  k.both((side) => {
    k.ball([0.09, -0.39, 0.52], [0.03, 0.025, 0.03], dark)
    k.at({ pos: [0.3, 0.14, -0.16], rot: [0, 30, -8 + wave(p, 7, side * 0.12) - p.sad * 40 - p.sleep * 34 - p.hurt * 30 + p.joy * 26 + p.wind * -14] }, () => ear(k, 0.9))
    k.limb([0.13, 0.26, -0.12], [0.18, 0.56, -0.18], 0.06, 0.045, cream)
    k.ball([0.185, 0.6, -0.185], 0.085, p.sleep ? brass : starDot)
  })
  k.line([[-0.09, -0.51, 0.51], [0, -0.53, 0.53], [0.1, -0.5, 0.5]], '#5a3550')
  k.wear([0, 0.02, -0.08], [0.4, 0.38, 0.38])
}

const dial = paint('#fff4d8', { gloss: 0.3 }, ([x, y]) => {
  const reach = Math.hypot(x, y)
  if (reach > 0.29) return brass
  return reach > 0.19 && share((Math.atan2(x, y) / TAU) * 12) < 0.3 ? dark : null
})

const FORE: Limb = { hip: [0.25, 1.4, 0.28], knee: [0.26, 0.76, 0.34], ankle: [0.25, 0.16, 0.3], folded: [[0.28, 0.42, 0.3], [0.36, 0.13, 0.78], [0.34, 0.1, 0.34]] }
const HIND: Limb = { hip: [0.24, 1.26, -0.5], knee: [0.27, 0.72, -0.66], ankle: [0.25, 0.16, -0.54], folded: [[0.28, 0.4, -0.46], [0.46, 0.14, -0.16], [0.44, 0.1, -0.62]] }
const NECK: Draw[] = [
  { radius: 0.3, look: NIGHT_PELTS.small, least: 0.36, most: 0.52 },
  { radius: 0.24, look: engraved(brass), least: 0.1, most: 0.52 },
  { radius: 0.19, look: engraved(brassDeep), least: 0.1, most: 0.52 },
  { radius: 0.145, look: engraved(brass), least: 0.1, most: 0.5 },
  { radius: 0.105, look: brassDeep, least: 0.1, most: 0.18 },
]

// What it looks at, it hits
const beam = (k: Rig, strength: number) => {
  if (strength < 0.7) return
  k.cone([0, 0, 1.15], [0, 0, 0.5], 0.3, lightPale)
  twinkle(k, [0, 0, 1.24], 0.5, starDot, 22)
}

// Everything it has ever looked at
const halo = (k: Rig, p: Pose) => {
  for (const i of count(8)) {
    const angle = ((i + p.t) / 8) * TAU
    const far = 0.76 + (i % 2) * 0.1
    twinkle(k, [Math.cos(angle) * far, Math.sin(angle) * far, 0.36], i % 2 ? 0.09 : 0.15, i % 2 ? lightPale : starDot)
  }
}

// Shows more of its length to whoever looks
const SIDEWAYS = -16
// A camelopard whose neck slides out and whose face is a lens
const telescopard: Creature = {
  id: 'telescopard', size: 1, gait: 'step', head: { at: [0, 3.9, 0.55], r: 0.86 }, life: { nod: 0 },
  build(k, p) {
    const [aims, shows] = beats(p)
    const lying = most(p.sleep, p.rest)
    k.at({ rot: [0, SIDEWAYS, 0] }, () => k.both(() => {
      hoofed(k, FORE, lying, 0.075)
      hoofed(k, HIND, lying, 0.075)
    }))
    const pitch = 9 + wave(p, 1.5) - p.wind * 14 + p.strike * 38 - p.cast * 9 + p.hurt * 4 + p.sleep * 74 + p.eat * 104 + p.sad * 38 + p.rest * 2 - p.joy * 6 - aims * 8 - shows * 6
    const reach = 0.88 - p.wind * 0.68 + p.strike * 0.12 + p.cast * 0.14 - p.hurt * 0.4 - p.sleep * 0.7 - p.eat * 0.12 - p.sad * 0.3 - p.rest * 0.14 + p.joy * 0.1 - aims * 0.6 - shows * 0.02
    const gaze = 8 + wave(p, 2, 0.3) + p.wind * 4 - p.strike * 10 - p.cast * 20 + p.sleep * 14 + p.eat * 62 + p.sad * 34 - p.joy * 18 - aims * 30 - shows * 20
    k.at({ pos: [0, -lying * 0.98, 0], rot: [0, SIDEWAYS, 0] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 1.52, 0.22], [0.37, 0.4, 0.4], pelts(k).coat)
        k.ball([0, 1.34, -0.42], [0.34, 0.33, 0.42], pelts(k).coat)
      })
      const wag = wave(p, 0.08) + p.joy * wave(p, 0.14, 0.1)
      k.tube([[0, 1.46, -0.78], [wag * 0.4, 1.5, -1.06], [wag * 0.8, 1.28, -1.24], [wag, 1.0, -1.26]], 0.05, 0.04, cream)
      k.plate(TUFT, 0.09, breeze, { pos: [wag, 1.04, -1.24], rot: [0, 90, -64 + wave(p, 12, 0.2)], round: 0.03 })
      twinkle(k, [wag * 1.3, 0.62, -1.36], 0.2, starDot, wave(p, 20))
      k.at({ pos: [0, 1.82, 0.28] }, () => {
        k.both(() => k.at({ pos: [0.32, 0, 0], rot: [0, 0, -90] }, () => {
          drum(k, -0.06, 0.06, 0.34, brass)
          k.at({ rot: [0, pitch, 0] }, () => drum(k, 0.03, 0.09, 0.32, dial))
          k.ball([0, 0.1, 0], [0.09, 0.05, 0.09], brassRim)
        }))
        k.at({ rot: [pitch, 0, p.hurt * -8] }, () => spyglass(k, p, NECK, reach, p.hurt, () =>
          k.at({ pos: [0, 0.26, 0.06], rot: [gaze - pitch, (p.view === 'front' ? 18 : 6) + wave(p, 5, 0.15) * (1 - p.strike), p.rest * 6 + p.hurt * 12], scale: 1.32 }, () => {
            lensHead(k, p)
            beam(k, p.strike)
            if (p.cast || p.joy === 1 || shows) halo(k, p)
            if (p.eat) twinkle(k, [0, -0.56, 0.62], 0.34 - p.eat * 0.08, starDot, 20)
          }), true))
      })
    })
  },
}

const CALF_FORE: Limb = { hip: [0.2, 0.9, 0.16], knee: [0.15, 0.5, 0.22], ankle: [0.27, 0.13, 0.18], folded: [[0.24, 0.32, 0.2], [0.34, 0.12, 0.56], [0.32, 0.09, 0.2]] }
const CALF_HIND: Limb = { hip: [0.2, 0.84, -0.42], knee: [0.17, 0.48, -0.5], ankle: [0.28, 0.13, -0.4], folded: [[0.24, 0.3, -0.36], [0.4, 0.12, -0.14], [0.38, 0.09, -0.48]] }
const FOLDED: Draw[] = [
  { radius: 0.31, look: brass, least: 0.13, most: 0.36 },
  { radius: 0.25, look: brassDeep, least: 0.12, most: 0.36 },
  { radius: 0.195, look: brass, least: 0.12, most: 0.34 },
  { radius: 0.145, look: brassDeep, least: 0.1, most: 0.3 },
]
const glassPane = paint('#d8f3f0', { gloss: 0.5 }, ([x, y]) => (Math.hypot(x, y) > 0.93 ? iris : Math.abs(x * 0.7 - y * 0.7 + 0.95) < 0.12 ? glint : null))

const mosaicPane = (p: Pose) => paint('#fff6e0', { gloss: 0.5 }, ([x, y]) => (Math.hypot(x, y) > 0.66 ? tumbled(x, y, p.t) : null))

// Bigger than its face, and held with great care
function monocle(k: Rig, p: Pose, near: number) {
  k.at({ pos: [-0.17, 0.12 - p.hurt * 0.1 - p.sad * 0.16, 0.62 + near], rot: [0, -6, p.hurt * -24] }, () => {
    k.ring([0, 0, 0], 0.46, 0.065, brassRim, [90, 0, 0])
    k.ball([0, 0, 0], [0.45, 0.45, 0.07], k.skin ? mosaicPane(p) : glassPane)
    if (k.skin) crownOfShards(k, 0.47, [0, 0, -0.02])
    k.eye([0, 0, 0.09], [0, 0, 1], [0.3, 0.33], { style: p.rest ? 'sleepy' : 'bold', iris: k.skin ? '#b04fd8' : '#36b8d8', look: [wave(p, 0.12, 0.2), -p.sad * 0.9] })
    k.tube([[0.08, -0.48, 0], [0.16, -0.62, -0.22], [0.17, -0.5, -0.56]], 0.055, 0.055, brassDeep)
    k.ball([0.08, -0.5, 0], 0.09, brass)
  })
}
function calfHead(k: Rig, p: Pose) {
  k.soft(0.1, () => {
    k.ball([0, 0.04, 0], [0.31, 0.29, 0.32], cream)
    k.ball([0, -0.14, 0.27], [0.2, 0.16, 0.22], creamPale)
  })
  k.both((side) => {
    k.ball([0.07, -0.12, 0.48], [0.028, 0.03, 0.02], dark)
    k.at({ pos: [0.24, 0.12, -0.08], rot: [0, 26, -4 + wave(p, 8, side * 0.12) - p.sad * 44 - p.sleep * 36 - p.hurt * 30 + p.joy * 28] }, () => ear(k, 0.86))
    k.limb([0.12, 0.26, -0.04], [0.16, 0.46, -0.08], 0.055, 0.045, cream)
    k.ball([0.165, 0.5, -0.085], 0.085, night)
  })
  k.eye([0.2, 0.08, 0.27], [0.7, 0, 1], [0.075, 0.09], { style: 'dot', dark: '#1a1838' })
  k.wear([0, 0.08, 0], [0.33, 0.32, 0.34])
  monocle(k, p, wave(p, 0.05, 0.1) + p.wind * -0.08 + p.strike * 0.16 + p.cast * 0.1)
}

const stalk = paint('#8fbf62')
const fluff = paint('#fffdf4', { grain: 0.16 })
const dandelion = (k: Rig, p: Pose) => {
  k.limb([0.06, -0.24, 0.42], [0.3, -0.44, 0.7], 0.03, 0.03, stalk)
  k.ball([0.33, -0.44, 0.74], 0.17 - p.eat * 0.04, fluff)
  if (p.eat < 1) plume(k, p, [0.4, -0.34, 0.74], { look: fluff, size: 0.05, tall: 0.5, drift: 0.4 })
}

// A calf that has only just been given its lens
const monocalf: Creature = {
  id: 'monocalf', size: 0.84, gait: 'step', head: { at: [-0.05, 1.98, 0.5], r: 0.76 }, life: { nod: 0 },
  build(k, p) {
    const [slips, springs] = beats(p)
    const lying = most(p.sleep, p.rest)
    k.both(() => {
      hoofed(k, CALF_FORE, lying, 0.07)
      hoofed(k, CALF_HIND, lying, 0.07)
    })
    k.at({ pos: [0, -lying * 0.56, 0] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 1.02, 0.08], [0.33, 0.33, 0.34], pelts(k).calf)
        k.ball([0, 0.94, -0.34], [0.3, 0.3, 0.32], pelts(k).calf)
      })
      const wag = wave(p, 0.08) + p.joy * wave(p, 0.16, 0.1)
      k.limb([0, 1.06, -0.6], [wag, 0.84, -0.8], 0.04, 0.035, cream)
      k.ball([wag, 0.78, -0.82], [0.08, 0.11, 0.08], night)
      const pitch = 14 + wave(p, 2) - p.wind * 10 + p.strike * 16 - p.cast * 10 + p.sleep * 50 + p.eat * 46 + p.sad * 26 - p.joy * 8
      const reach = 0.06 + p.joy * 0.2 + p.cast * 0.12 + slips * 0.4 + springs * 1.05 + p.strike * 0.3
      k.at({ pos: [0, 1.2, 0.18], rot: [pitch, 0, springs * -8] }, () => spyglass(k, p, FOLDED, reach, p.hurt + springs * 0.8, () =>
        k.at({ pos: [0, 0.24, 0.06], rot: [2 - pitch * 0.8 - p.cast * 12 + p.eat * 24 + p.sleep * 6, p.view === 'front' ? 6 : -8, p.rest * 8 + p.hurt * 10] }, () => {
          calfHead(k, p)
          if (p.eat) dandelion(k, p)
          if (springs) for (const [x, y, size] of [[0.66, 0.3, 0.17], [-0.78, 0.3, 0.13], [0.62, -0.3, 0.12]] as const) twinkle(k, [x, y, 0.2], size, starDot)
        })))
    })
  },
}

export const CAMELOPARDS: Creature[] = [monocalf, telescopard]
