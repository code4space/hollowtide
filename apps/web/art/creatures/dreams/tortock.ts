import type { V2, V3 } from '../../kit/math.ts'
import { beats, toward } from '../../kit/poses.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const disc = (radius: number, corners = 24): V2[] => count(corners).map((i) => [Math.cos((i / corners) * TAU) * radius, Math.sin((i / corners) * TAU) * radius])
const scatter = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }

const hide = paint('#a9b877', { grain: 0.04 }, ([x, y, z]) => (Math.sin(x * 7 + 1) * Math.sin(y * 8 + 2) * Math.sin(z * 7) > 0.5 ? hideDeep : null))
const hideDeep = paint('#8b9c5f')
const hideLight = paint('#d8dda4')
const claw = paint('#f1ead0', { gloss: 0.3 })
const cheek = paint('#eda184')
const rimWood = paint('#8a5a3b', { gloss: 0.2 }, ([x, y, z]) => {
  const sector = ((Math.atan2(x, z) / TAU) * 14 + 14.5) % 1
  return y > 0.42 ? moss : sector < 0.09 || y < -0.35 ? rimDeep : null
})
const rimDeep = paint('#663f2f')
const plastron = paint('#dcc48c')

const wall = paint('#b67a48', { gloss: 0.1 }, ([x, y, z]) => {
  const across = Math.abs(z) > Math.abs(x) ? x : z
  return Math.abs((((across + 1.2) * 2.6) % 1) - 0.5) > 0.44 ? wallDeep : Math.sin(y * 9 + Math.floor((across + 1.2) * 2.6) * 2.3) > 0.985 ? wallDeep : null
})
const gable = paint('#b67a48', { gloss: 0.1 }, ([x]) => (Math.abs(((x * 5.6 + 20) % 1) - 0.5) > 0.44 ? wallDeep : null))
const wallDeep = paint('#8d5836')
const trim = paint('#7a4a34', { gloss: 0.2 })
const SHINGLES = { rows: 4, columns: 5 }
const shingled = (plain: Material, edge: Material, growth: Material | null) => paint(plain.color, plain.look, ([x, , z]) => {
  const [down, along] = [((x + 1) / 2) * SHINGLES.rows, ((z + 1) / 2) * SHINGLES.columns]
  const row = Math.floor(down)
  const shifted = along + (row % 2) * 0.5
  const [u, v] = [shifted - Math.floor(shifted) - 0.5, down - row]
  if (growth && scatter(Math.floor(shifted * 2), row + 3) < 0.42 - v * 0.1) return growth
  return v > 0.8 - u * u * 1.4 || Math.abs(u) > 0.44 ? edge : null
})
const shingle = paint('#7d5242', { gloss: 0.1 })
const shingleEdge = paint('#573632')
const moss = paint('#7fb04a', { grain: 0.16 })
const mossLight = paint('#a5cc5c', { grain: 0.12 })
const daisy = paint('#fffbee')
const pollen = paint('#ffd04e')

const brass = paint('#ecb545', { gloss: 0.6 })
const brassDeep = paint('#b97f2c', { gloss: 0.4 })
const handInk = paint('#3c2a35')
const FACE = 0.33
const dialOf = (lit: number, warm: boolean) => {
  const paper = lit || warm ? paint(warm ? '#ffcf6a' : '#fff0b0', { glow: true }) : paint('#fff5dc')
  return paint(paper.color, paper.look, ([x, y]) => {
    const reach = Math.hypot(x, y) / FACE
    const hour = ((Math.atan2(x, y) / TAU) * 12 + 12.5) % 1
    if (reach > 0.7 && reach < 0.9 && Math.abs(hour - 0.5) < 0.14) return handInk
    return null
  })
}
const cavity = paint('#3a2230')
const tongue = paint('#a34a4a')
const lampLit = paint('#ffd86b', { glow: true }, ([x, y]) => (Math.abs(x) < 0.025 || Math.abs(y) < 0.025 ? trim : y < -0.04 && x > 0.03 && x < 0.1 ? chair : null))
const chair = paint('#a5552f')
const cone = paint('#8c5a34', { grain: 0.1 }, ([x, y, z]) => ((Math.floor((Math.atan2(x, z) / TAU) * 6 + 6.5 + y * 3) + Math.floor(y * 4 + 8)) % 2 ? coneLight : null))
const coneLight = paint('#b98250')

const stem = paint('#6fae45')
const sprout = paint('#8fe04f', { gloss: 0.3 }, ([x, y]) => (Math.abs(x) < 0.016 || Math.abs(((y * 7 + Math.abs(x) * 5) % 1) - 0.5) < 0.09 ? sproutVein : null))
const sproutVein = paint('#d6ff9c')
const LEAF = smooth([[0, 0], [0.13, 0.1], [0.19, 0.26], [0.13, 0.42], [0, 0.56], [-0.13, 0.42], [-0.19, 0.26], [-0.13, 0.1]], 3)
const lastLeaf = paint('#d9482c', { gloss: 0.3 }, ([x, y]) => (Math.abs(x) < 0.016 || Math.abs(((y * 7 + Math.abs(x) * 5) % 1) - 0.5) < 0.09 ? lastVein : null))
const lastVein = paint('#ffb45c')
const thread = paint('#ffe9c4')
const FALLEN = ['#e07a2f', '#c94f2b', '#efa53b', '#a83a2c'].map((color) => paint(color, { gloss: 0.15 }))
const spiral = paint('#d5dbe6', { gloss: 0.6 })
const petal = paint('#ffdc4f')
const mote = paint('#ffe98a', { glow: true })

const [EAVE, RIDGE, SLOPE] = [1.36, 2.0, 41]
const GABLE: V2[] = [[-0.46, 0.7], [0.46, 0.7], [0.46, 1.56], [0, 1.96], [-0.46, 1.56]]

// The hand turns back while everybody looks at the leaf
const hands = (k: Rig, minute: number, hour: number) => {
  for (const [angle, long, thick] of [[hour, 0.17, 0.034], [minute, 0.25, 0.026]] as const) k.at({ rot: [0, 0, -angle] }, () => {
    k.limb([0, -0.03, 0.05], [0, long, 0.05], thick, thick * 0.7, handInk)
  })
  k.ball([0, 0, 0.06], 0.04, brass)
}

// Where a cuckoo should be
function caller(k: Rig, out: number, bow: number) {
  if (!out) return
  const reach = 0.1 + out * 0.42
  k.tube(count(9).map((i): V3 => [Math.sin(i * 2.4) * 0.05, Math.cos(i * 2.4) * 0.05, (i / 8) * reach]), 0.018, 0.018, spiral)
  k.at({ pos: [0, -0.1, reach], rot: [bow, 34, 0], scale: 0.62 + out * 0.36 }, () => {
    k.plate(LEAF, 0.05, k.skin ? lastLeaf : sprout, { round: 0.025 })
    k.both(() => k.eye([0.065, 0.3, 0.05], [0, 0, 1], [0.035, 0.05], { style: 'dot', dark: '#1f3a2a', white: '#ffffff' }))
  })
}

function house(k: Rig, p: Pose, door: number, out: number) {
  const lit = p.cast + p.joy * 0.4 + (out === 1 ? 1 : 0)
  k.box([0, 1.12, 0], [0.46, 0.46, 0.5], 0.04, wall)
  for (const z of [0.5, -0.5]) k.plate(GABLE, 0.05, gable, { pos: [0, 0, z], round: 0.02 })
  k.both((side) => {
    k.at({ pos: [0.35, (EAVE + RIDGE) / 2, 0], rot: [0, 0, -SLOPE] }, () => k.box([0, 0.02, 0], [0.5, 0.055, 0.7], 0.03, shingled(shingle, shingleEdge, k.skin ? null : moss)))
    for (const z of [0.68, -0.68]) k.limb([0, RIDGE + 0.02, z], [0.7, EAVE + 0.02, z], 0.06, 0.06, trim)
    k.box([0.46, 0.72, 0], [0.05, 0.06, 0.55], 0.03, trim)
    if (!k.skin) for (const [x, z, size] of [[0.62, 0.42, 0.13], [0.68, 0.16, 0.1], [0.6, -0.36, 0.14], [0.3, -0.1, 0.12]] as const) {
      k.ball([x, EAVE + 0.1 + (0.62 - x) * 0.86, z * (side === 1 ? 1 : -1)], [size, size * 0.55, size * 1.1], mossLight, [0, 0, -SLOPE])
    }
  })
  k.limb([0, RIDGE + 0.03, 0.72], [0, RIDGE + 0.03, -0.72], 0.075, 0.075, trim)

  k.at({ pos: [0, 1.16, 0.54] }, () => {
    k.plate(disc(FACE), 0.05, dialOf(lit, k.skin), { round: 0.01 })
    k.ring([0, 0, 0.02], FACE + 0.02, 0.045, brass, [90, 0, 0])
    const back = p.cast * 150 + p.strike * 50 + p.wind * 24 + (p.special ? 90 : 0) - p.sad * 90
    hands(k, 90 - back, 8 - back / 12 + p.sad * 150 - (p.special ? 1 : 0))
  })
  k.at({ pos: [0, 1.66, 0.54] }, () => {
    k.box([0, 0, 0], [0.15, 0.15, 0.03], 0.06, trim)
    k.box([0, 0, 0.025], [0.11, 0.115, 0.02], 0.05, door ? cavity : trim)
    k.at({ pos: [-0.11, 0, 0.045], rot: [0, -door * 125, 0] }, () => {
      k.box([0.11, 0, 0.012], [0.11, 0.115, 0.018], 0.03, wall)
      k.ball([0.17, 0, 0.04], 0.025, brass)
    })
    caller(k, out, out === 1 ? 34 : 8)
  })
  // Somebody has moved in
  k.at({ pos: [0, 1.4, -0.53], rot: [0, 180, 0] }, () => {
    k.plate(disc(0.18), 0.03, p.sleep ? cavity : lampLit, { round: 0.01 })
    k.ring([0, 0, 0.02], 0.19, 0.04, trim, [90, 0, 0])
  })
  k.at({ pos: [0, 0.98, -0.56], rot: [0, 180, wave(p, 10) + p.wind * 90 + p.strike * 200 + p.cast * 120] }, () => {
    k.limb([0, 0, 0], [0, 0, 0.16], 0.045, 0.045, brassDeep)
    k.both(() => k.ring([0.12, 0, 0.18], 0.085, 0.04, brass, [90, 0, 0]))
  })
  crown(k, p)
}

function crown(k: Rig, p: Pose) {
  const droop = p.sad * 70 + p.sleep * 52 + p.hurt * 30 - p.joy * 6
  const breeze = wave(p, 7, 0.1) + p.walk * wave(p, 9) - p.strike * 26 + p.wind * 16
  if (k.skin) {
    count(22).forEach((i) => {
      const [side, row, column] = [i % 2 ? 1 : -1, Math.floor(i / 2) % 3, Math.floor(i / 6)]
      const [x, z] = [0.16 + row * 0.22, -0.56 + column * 0.36 + (row % 2) * 0.16]
      k.at({ pos: [x * side, RIDGE + 0.1 - x * 0.87, z], rot: [0, 0, side * -SLOPE] }, () =>
        k.at({ rot: [76, side * (30 + scatter(i, 2) * 50), 0], scale: 0.58 }, () => k.plate(LEAF, 0.06, FALLEN[i % 4]!, { pos: [0, -0.28, 0], round: 0.03 })))
    })
    // It has been about to for weeks
    const end: V3 = [0.12 + wave(p, 0.05, 0.2), RIDGE - 0.02 + wave(p, 0.03) - p.sad * 0.1, 0.96]
    k.tube([[0, RIDGE + 0.06, 0.7], [0.02, RIDGE + 0.2, 0.86], end], 0.022, 0.018, thread)
    return k.at({ pos: end, rot: [0, 26, 168 + breeze * 1.6], scale: 0.78 }, () => k.plate(LEAF, 0.045, lastLeaf, { round: 0.02 }))
  }
  k.at({ pos: [0, RIDGE + 0.06, 0.34], rot: [droop * 0.4, 0, breeze - 6] }, () => {
    k.tube([[0, 0, 0], [0.02, 0.12, 0.01], [-0.02, 0.2, 0.02]], 0.038, 0.03, stem)
    k.at({ pos: [-0.02, 0.19, 0.02], rot: [droop * 0.5, 30, 14 + breeze] }, () => k.plate(LEAF, 0.045, sprout, { round: 0.025 }))
  })
  for (const [x, z] of [[0.36, 0.5], [-0.3, -0.3], [0.52, -0.06]] as const) flower(k, [x, RIDGE + 0.12 - Math.abs(x) * 0.87, z], 0.7)
}
const flower = (k: Rig, at: V3, size: number) => k.at({ pos: at, rot: [-20, 24, 0], scale: size }, () => {
  for (const i of count(5)) k.ball([Math.cos((i / 5) * TAU) * 0.075, Math.sin((i / 5) * TAU) * 0.075, 0], [0.05, 0.05, 0.03], daisy)
  k.ball([0, 0, 0.03], 0.04, pollen)
})

function weights(k: Rig, p: Pose) {
  const swing = wave(p, 20) * (1 - p.sleep * 0.7) + p.walk * wave(p, 8, 0.2) + p.wind * 46 - p.strike * 74 - p.joy * 20 + p.hurt * 26
  k.at({ pos: [0.78, 1.3, 0.1], rot: [swing, 0, 4] }, () => {
    k.limb([-0.16, 0.05, 0], [0.02, 0.02, 0], 0.035, 0.035, trim)
    k.limb([0, 0, 0], [0, -0.52, 0], 0.026, 0.026, brassDeep)
    k.ball([0, -0.62, 0], [0.075, 0.18, 0.18], brass)
    k.ball([0.05, -0.62, 0], [0.05, 0.1, 0.1], brassDeep)
  })
  for (const [z, long] of [[0.22, 0.34], [-0.2, 0.52]] as const) {
    const sway = wave(p, 0.03, z) + p.walk * wave(p, 0.05, z)
    k.tube([[-0.74, 1.3, z], [-0.76, 1.3 - long * 0.5, z + sway * 0.5], [-0.77, 1.3 - long, z + sway]], 0.02, 0.02, brassDeep)
    k.ball([-0.78, 1.2 - long, z + sway], [0.1, 0.16, 0.1], cone)
  }
}

const legs = (k: Rig, p: Pose, tuck: number) => k.both((side) => {
  for (const front of [true, false]) {
    const z = front ? 0.5 : -0.5
    const step = front && side === -1 ? p.strike * 0.16 : 0
    const foot: V3 = [0.5 - tuck * 0.1, 0.11, z * (1.06 - tuck * 0.24) + step]
    const rear = front ? p.joy * 0.16 : 0
    k.limb([0.36, 0.44 - tuck * 0.14, z * 0.8], [foot[0], foot[1] + 0.04 + rear, foot[2]], 0.21, 0.18, hide)
    for (const i of [-1, 0, 1]) k.ball([foot[0] + i * 0.085, 0.06 + rear, foot[2] + 0.13 - Math.abs(i) * 0.03], [0.05, 0.05, 0.06], claw)
  }
})

const smileAt = (bend: number): V3[] => count(9).map((i) => {
  const t = i / 4 - 1
  return [t * 0.19, -0.1 + Math.abs(t) ** 1.7 * bend, 0.36 - t * t * 0.12]
})
function head(k: Rig, p: Pose) {
  k.soft(0.08, () => {
    k.ball([0, 0.04, 0], [0.28, 0.27, 0.29], hide)
    k.ball([0, -0.05, 0.17], [0.21, 0.16, 0.21], hide)
  })
  k.ball([0, -0.11, 0.13], [0.2, 0.12, 0.22], hideLight)
  const [open, glad] = [p.strike * 0.7 + (p.eat && p.eat < 1 ? 0.8 : 0), p.joy || p.special === 1]
  if (open > 0.3) k.ball([0, -0.14, 0.29], [0.1, 0.03 + open * 0.03, 0.08], tongue)
  else k.line(smileAt(p.sad ? -0.05 : glad ? 0.13 : 0.08), '#4f5530')
  k.both((side) => {
    if (glad && !p.special) k.line([[0.1, 0.09, 0.3], [0.165, 0.14, 0.27], [0.23, 0.09, 0.23]], '#2f3324', [0.5, 0.1, 1], 2)
    else k.eye([0.165, 0.09, 0.25], [0.56, 0.06, 1], [0.108, 0.135], { style: p.strike || p.special ? 'round' : p.rest ? 'sleepy' : 'calm', iris: '#7a4a1e', white: '#fffbe8', dark: '#2b2218', look: p.special ? [0.3 * side, 0.9] : [0, p.sad || p.eat ? -0.6 : 0] })
    // Eyebrows, of a kind
    k.at({ pos: [0.18, 0.225 + (glad ? 0.03 : 0), 0.2], rot: [0, 34, -20 - p.sad * 16 + p.strike * 40] }, () => {
      k.ball([-0.02, 0, 0], [0.09, 0.045, 0.06], mossLight)
      k.ball([0.07, -0.02, -0.01], [0.06, 0.05, 0.055], moss)
    })
    k.ball([0.2, -0.06, 0.2], [0.05, 0.03, 0.03], cheek, [0, 50, 0])
    k.line([[0.05, 0.0, 0.385], [0.06, 0.0, 0.382]], '#4f5530', [0.2, 0.4, 1])
  })
  k.wear([0, 0.03, 0.02], 0.29)
}

const dandelion = (k: Rig, at: V3, eaten: boolean) => k.at({ pos: at, rot: [0, 20, -62] }, () => {
  k.limb([0, -0.24, 0], [0, 0.12, 0], 0.024, 0.02, stem)
  if (!eaten) for (const i of count(8)) k.ball([Math.cos((i / 8) * TAU) * 0.075, 0.16, Math.sin((i / 8) * TAU) * 0.075], [0.055, 0.04, 0.055], petal)
  if (!eaten) k.ball([0, 0.18, 0], [0.07, 0.05, 0.07], pollen)
})

// All the time in the world, and a small door in front of it
export const tortock: Creature = {
  id: 'tortock', size: 1, head: { at: [0, 1.26, 0.6], r: 0.94 }, life: { nod: 0 },
  build(k, p) {
    const [ajar, sung] = beats(p)
    const tuck = Math.min(1, p.sleep + p.rest * 0.8 + p.hurt * 0.3)
    const sink = 0.1 + p.joy * 0.05 + tuck * 0.19 + p.sad * 0.05 + p.wind * 0.05 + p.eat * 0.03
    const indoors = p.sleep * 0.62 + p.hurt * 0.4 + p.sad * 0.12 + p.wind * 0.2
    legs(k, p, tuck)
    k.at({ pos: [0, -sink, p.strike * 0.12 - p.wind * 0.06] }, () => {
      k.ball([0, 0.54, 0.02], [0.58, 0.24, 0.76], plastron)
      k.cone([0, 0.5, -0.74], [wave(p, 0.04), 0.4, -1.02], 0.1, hide)
      k.ball([0, 0.66, 0], [0.78, 0.25, 0.92], rimWood)
      k.at({ pos: [0, 0.7, 0], rot: [p.strike * 5 - p.wind * 5 - p.joy * 4, 0, wave(p, 1) + p.hurt * 5 + p.joy * wave(p, 4)] }, () => k.at({ pos: [0, -0.7, 0] }, () => {
        house(k, p, Math.min(1, ajar * 0.5 + sung + p.joy * 0.4), ajar ? 0.25 : sung)
        weights(k, p)
      }))
      if (!k.skin) for (const [x, y, z, size] of [[0.6, 0.8, 0.42, 0.13], [-0.5, 0.82, 0.56, 0.14], [0.52, 0.82, -0.56, 0.15], [-0.62, 0.8, -0.3, 0.14]] as const) k.ball([x, y, z], [size, size * 0.6, size], mossLight)

      const face = toward([0, 0.98 + wave(p, 0.02, 0.1), 1.12], [p.strike, [0, 0.86, 1.32]], [p.cast, [0, 1.12, 1.04]], [p.joy, [0, 1.1, 1.08]], [p.sad, [0, 0.62, 1.1]], [p.eat, [0, 0.62 - (p.eat === 1 ? 0.06 : 0), 1.2]], [p.rest, [0, 0.84, 1.1]], [sung, [0, 1.06, 1.08]])
      const at: V3 = [face[0], face[1] * (1 - indoors) + 0.6 * indoors, face[2] - indoors * 0.52]
      k.limb([0, 0.58, 0.5], [0, at[1] - 0.1, at[2] - 0.14], 0.19, 0.15, hide)
      k.at({ pos: at, rot: [p.sad * 18 + p.eat * 14 - p.joy * 14 - p.cast * 10 - sung * 14 + p.sleep * 6, p.special ? 8 : wave(p, 3, 0.2), wave(p, 2, 0.3) + ajar * 8], scale: 1.24 }, () => head(k, p))
      if (p.eat) dandelion(k, [0.02, at[1] - 0.12, at[2] + 0.42], p.eat === 1)
    })
    if (p.cast) for (const [x, y, z, size] of [[-0.62, 1.5, 0.8, 0.07], [0.5, 0.9, 0.9, 0.055], [-0.36, 2.2, 0.6, 0.06], [0.66, 1.9, 0.6, 0.07], [0.1, 0.6, 1.2, 0.05]] as const) k.ball([x, y, z], size, mote)
  },
}
