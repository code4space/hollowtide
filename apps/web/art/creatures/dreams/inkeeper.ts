import { sub, unit, type V2, type V3 } from '../../kit/math.ts'
import { beats, stride, toward } from '../../kit/poses.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const disc = (radius: number, corners = 22): V2[] => count(corners).map((i) => [Math.cos((i / corners) * TAU) * radius, Math.sin((i / corners) * TAU) * radius])
// A point around the cask, by heading in degrees
const round = (heading: number, reach: number, y: number): V3 => [Math.sin((heading * TAU) / 360) * reach, y, Math.cos((heading * TAU) / 360) * reach]

const SKIN = '#4c83cf'
const skin = paint(SKIN, { gloss: 0.3 })
const freckled = paint(SKIN, { gloss: 0.3 }, ([x, y, z]) => (z < 0.35 && Math.sin(x * 6 + 0.6) * Math.sin(y * 6 + z * 3) > 0.62 ? freckle : null))
const freckle = paint('#79b3ec')
const sucker = paint('#ffd2ac', { gloss: 0.1 })
const blush = paint('#f58f86')
const gullet = paint('#7c2f45')

const staves = (plain: string, gap: string, light: string) => {
  const [seam, pale] = [paint(gap), paint(light, { grain: 0.06 })]
  return paint(plain, { gloss: 0.12, grain: 0.06 }, ([x, , z]) => {
    const along = (Math.atan2(x, z) / TAU) * 15 + 30.5
    const at = along - Math.floor(along)
    return at < 0.1 ? seam : Math.floor(along) % 3 === 1 ? pale : null
  })
}
const cask = staves('#a8683c', '#6d3d28', '#bb7a48')
const inside = paint('#4a2a24')
const iron = paint('#4b4660', { gloss: 0.5 })
const ironDark = paint('#2f2a42', { gloss: 0.3 })
const copper = paint('#e0814a', { gloss: 0.7 })
const copperDeep = paint('#a9532f', { gloss: 0.5 })
const brass = paint('#f2bd4a', { gloss: 0.6 })
const cloth = paint('#fff3dc', {}, ([x, y]) => (y < -0.205 ? stripe : Math.abs(x) < 0.115 && y < 0.03 && y > -0.13 ? (y > -0.005 || Math.abs(x) > 0.09 || y < -0.105 ? seamed : null) : null))
const stripe = paint('#d9513f')
const seamed = paint('#dcc39d')
const bowl = paint('#fff3dc', { gloss: 0.3 }, ([, y]) => (y > 0.2 && y < 0.55 ? stripe : null))
const soup = paint('#ffb347', { glow: true })
const steam = paint('#fff8ea', { glow: true })
const ink = paint('#241d52', { gloss: 0.8 })
const inkLight = paint('#4a3f96', { gloss: 0.6 })
const snow = paint('#ffffff', { gloss: 0.1 })
const bough = paint('#3f8a55', { grain: 0.2 })
const boughDark = paint('#2b6a48', { grain: 0.2 })
const berry = paint('#ff5a4c', { gloss: 0.6 })

type Fire = Record<'low' | 'mid' | 'high', Material>
const lit = (low: string, mid: string, high: string): Fire => ({ low: paint(low, { glow: true }), mid: paint(mid, { glow: true }), high: paint(high, { glow: true }) })
const [EMBER, GOLD] = [lit('#ff7a2a', '#ffb83d', '#fff3b8'), lit('#ffb02e', '#ffdc55', '#fffbe0')]
const cold = paint('#5a3040')

const HATCH = 0.2
// Bars in front, and a fire that breathes behind them
const hatch = (fire: Fire, heat: number) => paint(fire.low.color, fire.low.look, ([x, y]) => {
  if (Math.abs(((x + 1) % 0.13) - 0.065) < 0.017) return ironDark
  const from = Math.hypot(x * 1.1, y + 0.13) / heat
  return from < 0.11 ? fire.high : from < 0.2 ? fire.mid : from < 0.33 ? null : cold
})

const [FLOOR, RIM] = [0.3, 1.14]
const STACK = [[0, 0.4], [0.2, 0.47], [0.42, 0.5], [0.64, 0.47], [0.84, 0.4]] as const
function barrel(k: Rig, p: Pose, heat: number) {
  const fire = k.skin ? GOLD : EMBER
  k.soft(0.1, () => { for (const [up, wide] of STACK) k.ring([0, FLOOR + 0.02 + up * 0.94, 0], wide, 0.13, cask) })
  k.ball([0, FLOOR + 0.04, 0], [0.44, 0.12, 0.44], inside)
  k.ball([0, RIM - 0.14, 0], [0.42, 0.06, 0.42], inside)
  for (const [y, wide] of [[0.41, 0.562], [0.98, 0.568]] as const) k.ring([0, y, 0], wide, 0.048, iron)
  k.ring([0, RIM + 0.02, 0], 0.45, 0.07, cask)

  k.at({ pos: [0, 0.68, 0.6] }, () => {
    k.plate(disc(HATCH), 0.07, hatch(fire, heat), { round: 0.01 })
    k.ring([0, 0, 0.02], HATCH + 0.02, 0.045, iron, [90, 0, 0])
    k.ball([HATCH + 0.05, 0, 0.05], 0.04, brass)
  })
  // The window at the back
  k.at({ pos: [0, 0.76, -0.61], rot: [0, 180, 0] }, () => {
    k.plate(disc(0.13), 0.04, p.sleep ? ironDark : fire.mid, { round: 0.01 })
    k.ring([0, 0, 0.02], 0.14, 0.035, iron, [90, 0, 0])
    k.box([0, 0, 0.04], [0.13, 0.014, 0.014], 0.01, iron)
    k.box([0, 0, 0.04], [0.014, 0.13, 0.014], 0.01, iron)
  })
  if (k.skin) winter(k)
}

// The rim keeps what fell last night
function winter(k: Rig) {
  k.soft(0.06, () => { for (const i of count(9)) k.ball(round(i * 40 + 14, 0.46, RIM + 0.07), [0.17, 0.07, 0.17], snow) })
  for (const i of count(16)) {
    const at = round(i * 22.5, 0.6, 1.0 - (i % 2) * 0.05)
    k.ball(at, [0.13, 0.075, 0.13], i % 2 ? bough : boughDark)
    if (i % 4 === 1) k.ball(round(i * 22.5 + 6, 0.7, 0.97), 0.048, berry)
  }
}

// Bends once on the way, and rolls up at the end
interface Reach { from: V3; by: V3; to: V3; roll?: number; up?: V3; under?: V3; thick?: number }
function arm(k: Rig, { from, by, to, roll = 0.075, up = [0, 1, 0], under = [0, -1, 0], thick = 0.115 }: Reach) {
  const path = count(8).map((i): V3 => {
    const t = i / 7
    return [0, 1, 2].map((a) => from[a]! * (1 - t) ** 2 + by[a]! * 2 * t * (1 - t) + to[a]! * t * t) as V3
  })
  const out = unit(sub(to, by))
  for (const i of count(roll ? 6 : 0)) {
    const [turn, far] = [((i + 1) / 6) * TAU * 0.8, roll * (1 - i * 0.07)]
    path.push([0, 1, 2].map((a) => to[a]! + out[a]! * Math.sin(turn) * far + up[a]! * (1 - Math.cos(turn)) * far) as V3)
  }
  const wide = (i: number) => thick + (0.03 - thick) * (i / (path.length - 1)) ** 0.62
  k.soft(0.03, () => path.slice(1).forEach((point, i) => k.limb(path[i]!, point, wide(i), wide(i + 1), skin)))
  path.slice(2, 9).forEach(([x, y, z], i) => {
    const off = wide(i + 2) * 0.72
    k.ball([x + under[0] * off, y + under[1] * off, z + under[2] * off], wide(i + 2) * 0.5, sucker)
  })
}

// Four of them carry the house
const FEET = [28, 118, 208, 298] as const
const feet = (k: Rig, p: Pose, sit: number) => FEET.forEach((heading, i) => {
  const [swing, up] = stride(p, i % 2 ? 0.5 : 0)
  const turned = heading + swing * 16
  const long = 0.84 + sit * 0.1 + p.strike * (i === 0 || i === 3 ? 0.12 : -0.04) - p.hurt * 0.1
  const lift = up * 0.22 + p.joy * 0.05
  arm(k, { from: round(heading, 0.3, 0.34), by: round(turned, 0.62, 0.34 + lift), to: round(turned + 8, long, 0.075 + lift), roll: 0.14 + wave(p, 0.014, i * 0.25), under: round(turned - 90, 1, 0), thick: 0.15 })
})

const swell = (i: number) => 0.016 + Math.sin((i / 7) * Math.PI) * 0.038
// One thin curl, never the same twice
const curl = (k: Rig, p: Pose, at: V3, much: number, rise = 0.42, turn = 0) => {
  const from = p.t + turn
  const path = count(8).map((i): V3 => {
    const up = i / 7
    return [at[0] + Math.sin((up * 0.9 - from) * TAU) * 0.1 * (0.25 + up), at[1] + up * rise * much, at[2] + up * 0.03]
  })
  k.soft(0.05, () => path.slice(1).forEach((to, i) => k.limb(path[i]!, to, swell(i), swell(i + 1), steam)))
}

// Copper, older than the house
function pot(k: Rig, p: Pose, lid: number, askew: number) {
  k.soft(0.06, () => { for (const [y, wide] of [[0.02, 0.22], [0.1, 0.27], [0.2, 0.275], [0.3, 0.275]] as const) k.ring([0, y, 0], wide, 0.085, copper) })
  k.ball([0, 0.03, 0], [0.26, 0.1, 0.26], copperDeep)
  k.ring([0, 0.37, 0], 0.345, 0.034, copperDeep)
  k.ball([0, 0.35, 0], [0.31, 0.03, 0.31], soup)
  k.both(() => k.ring([0.42, 0.24, 0], 0.09, 0.036, brass, [90, 0, 0]))
  if (!p.sleep) curl(k, p, [0.3, 0.46, -0.1], 0.9 + p.cast * 0.7 + p.joy * 0.4 - p.sad * 0.4, 0.42)
  k.at({ pos: [askew * 0.16, 0.41 + lid, 0], rot: [lid * 26, 0, -askew * 26 - lid * 30 + wave(p, 2.5, 0.3)] }, () => {
    k.ball([0, 0, 0], [0.33, 0.1, 0.33], copper)
    k.ring([0, 0, 0], 0.325, 0.024, copperDeep)
    k.ball([0, 0.13, 0], [0.085, 0.07, 0.085], brass)
    k.wear([0, 0.1, 0], 0.4)
  })
}

const smileAt = (bend: number): V3[] => count(9).map((i) => {
  const t = i / 4 - 1
  return [t * 0.13, 1.315 + Math.abs(t) ** 1.7 * bend, 0.44 - t * t * 0.05]
})
function face(k: Rig, p: Pose, kind: number) {
  const open = p.strike * 0.5 + p.joy * 0.6 + p.cast * 0.5 + (p.eat && p.eat < 1 ? 0.7 : 0) + kind * 0.6
  if (open > 0.2) {
    k.ball([0, 1.3, 0.41], [0.075 + open * 0.05, 0.035 + open * 0.05, 0.06], gullet)
    k.ball([0, 1.27 - open * 0.02, 0.45], [0.06, 0.03, 0.03], blush)
  } else k.line(smileAt(p.sad || p.hurt ? -0.045 : 0.06), k.skin ? '#5c1226' : '#23366f')
  k.both((side) => {
    if (kind) k.line([[0.13, 1.5, 0.46], [0.215, 1.56, 0.44], [0.3, 1.5, 0.39]], '#1d1840', [0.4, 0.1, 1], 2)
    else k.eye([0.215, 1.5, 0.385], [0.42, 0.04, 1], [0.125, 0.15], {
      style: p.strike ? 'bold' : p.rest || p.sad ? 'sleepy' : 'round', iris: '#d9731c', white: '#fffaf0', dark: '#1d1840',
      look: [side * 0.1, p.sad || p.rest ? -0.7 : p.eat ? -0.4 : 0.05],
    })
    k.ball([0.335, 1.37, 0.31], [0.07, 0.04, 0.04], blush, [0, 48, 0])
    // Brows, or as close as it gets
    k.at({ pos: [0.23, 1.68, 0.34], rot: [-20, 30, -14 - p.sad * 18 + p.strike * 34 - p.hurt * 16 + p.joy * 6] }, () => k.ball([0, 0, 0], [0.09, 0.03, 0.04], freckle))
  })
  k.limb([0.36, 1.26, -0.06], [0.52, 1.3, 0.04], 0.075, 0.06, skin)
}

const apron = (k: Rig, p: Pose) => k.at({ pos: [0, RIM - 0.03, 0.57], rot: [-7 - p.strike * 8 + wave(p, 1.5, 0.2), 0, 0] }, () => {
  k.plate([[-0.2, 0.06], [0.2, 0.06], [0.25, -0.2], [0.23, -0.25], [-0.23, -0.25], [-0.25, -0.2]], 0.05, cloth, { round: 0.015 })
})

// The strings, tied by somebody with a hand to spare
const bow = (k: Rig, p: Pose) => {
  k.tube([[-0.3, 1.2, 0.24], [-0.4, 1.17, 0], [-0.24, 1.16, -0.3], [0, 1.15, -0.4], [0.24, 1.16, -0.3], [0.4, 1.17, 0], [0.3, 1.2, 0.24]], 0.03, 0.03, cloth)
  k.at({ pos: [0, 1.15, -0.44], rot: [0, 0, wave(p, 3, 0.2)] }, () => {
    k.both(() => k.ball([0.12, 0.02, 0], [0.11, 0.07, 0.045], cloth, [0, 0, 18]))
    k.both(() => k.limb([0.02, 0, 0], [0.11, -0.2, 0.02], 0.03, 0.04, cloth))
    k.ball([0, 0, -0.02], 0.045, stripe)
  })
}

const lantern = (k: Rig, at: V3, sway: number, glow: number) => k.at({ pos: at, rot: [0, 0, sway] }, () => {
  const fire = k.skin ? GOLD : EMBER
  k.ring([0, -0.04, 0], 0.07, 0.022, brass, [90, 40, 0])
  k.cone([0, -0.2, 0], [0, -0.06, 0], 0.16, ironDark)
  k.ball([0, -0.33, 0], [0.135, 0.15, 0.135], glow > 0.4 ? fire.mid : fire.low)
  k.ball([-0.03, -0.35, 0.05], [0.075, 0.09, 0.1], glow > 0.4 ? fire.high : fire.mid)
  for (const a of [20, 110, 200, 290]) k.limb(round(a, 0.13, -0.2), round(a, 0.13, -0.47), 0.018, 0.018, ironDark)
  k.ball([0, -0.49, 0], [0.16, 0.045, 0.16], ironDark)
})

const ladle = (k: Rig, at: V3, turn: V3, full: boolean) => k.at({ pos: at, rot: turn }, () => {
  k.tube([[0, -0.36, 0], [0, 0.3, 0], [0, 0.4, 0.02]], 0.036, 0.032, brass)
  k.at({ pos: [-0.02, 0.5, 0.06], rot: [42, 0, 8] }, () => {
    k.ball([0, -0.05, 0], [0.18, 0.11, 0.18], brass)
    k.ring([0, 0.05, 0], 0.16, 0.03, copperDeep)
    k.ball([0, 0.06, 0], [0.145, 0.035, 0.145], full ? soup : ironDark)
  })
})
const bowlAt = (k: Rig, p: Pose, at: V3, tilt = 0) => k.at({ pos: at, rot: [tilt, 0, 0] }, () => {
  k.ball([0, 0, 0], [0.18, 0.13, 0.18], bowl)
  k.ring([0, 0.07, 0], 0.155, 0.032, bowl)
  k.ball([0, 0.08, 0], [0.14, 0.035, 0.14], soup)
  curl(k, p, [0.02, 0.12, 0], 0.7, 0.36, 0.4)
})
const cup = (k: Rig, at: V3) => k.at({ pos: at, rot: [14, 20, -10] }, () => {
  k.limb([0, -0.08, 0], [0, 0.08, 0], 0.1, 0.12, bowl)
  k.ring([0.15, 0, 0], 0.06, 0.025, bowl, [90, 0, 0])
})

// One pot of ink, thrown perfectly
const splash = (k: Rig, strength: number) => k.at({ pos: [-0.12, 1.12, 1.0], scale: 0.7 + strength * 0.3 }, () => {
  k.soft(0.08, () => {
    k.ball([0, 0, 0.12], [0.2, 0.18, 0.16], ink)
    for (const [x, y, z, r] of [[0.2, 0.18, 0.2, 0.09], [-0.24, 0.12, 0.24, 0.1], [0.08, -0.2, 0.24, 0.09], [-0.1, 0.27, 0.2, 0.07], [0.26, -0.08, 0.26, 0.07]] as const) k.limb([0, 0, 0.1], [x, y, z], 0.08, r, ink)
  })
  for (const [x, y, z, r] of [[-0.4, 0.24, 0.34, 0.06], [0.34, 0.32, 0.3, 0.05], [0.02, -0.38, 0.32, 0.055], [-0.34, -0.2, 0.4, 0.05]] as const) k.ball([x, y, z], r, ink)
  k.ball([-0.06, 0.06, 0.27], [0.06, 0.05, 0.03], inkLight)
})

function hands(k: Rig, p: Pose, open: number) {
  const held = p.sleep
  // Light for whoever is still on the road
  const lamp = toward([1.1, 1.84, -0.04], [p.wind, [1.0, 1.66, -0.24]], [p.strike, [1.04, 1.6, -0.3]], [p.cast, [1.1, 2.16, 0.06]], [p.hurt, [1.0, 1.44, -0.04]], [p.joy, [1.06, 2.2, 0.06]], [p.sad, [1.0, 1.24, 0.06]], [held, [1.0, 0.98, 0.1]], [p.rest, [1.06, 1.56, -0.04]], [open, [1.14, 2.1, 0.1]])
  arm(k, { from: [0.28, 1.12, -0.06], by: [1.12, 1.06, -0.1], to: lamp, up: [-1, 0, 0], under: [0.5, -0.1, 0.8] })
  lantern(k, [lamp[0] - 0.06, lamp[1] - 0.02, lamp[2] + 0.02], wave(p, 6, 0.2) + p.walk * wave(p, 10) + p.hurt * 18 - p.strike * 14, 1 - p.sleep - p.sad * 0.5)

  // One stirs, and tastes, and points
  const spoon = toward([-0.96, 1.62 + wave(p, 0.03), 0.1], [p.wind, [-0.66, 1.94, -0.36]], [p.strike, [-0.56, 1.26, 0.86]], [p.cast, [-0.86, 1.98, 0.2]], [p.hurt, [-0.8, 1.3, 0.1]], [p.eat, [-0.3, 1.2, 0.76]], [p.joy, [-0.84, 1.94, 0.2]], [p.sad, [-0.76, 1.08, 0.24]], [held, [-0.76, 1.0, 0.2]], [p.rest, [-0.5, 1.14, 0.62]], [open, [-0.9, 1.9, 0.24]])
  arm(k, { from: [-0.28, 1.12, 0], by: toward([-0.9, 1.06, 0.04], [p.strike, [-0.7, 1.5, 0.3]], [p.eat, [-0.74, 1.0, 0.5]]), to: spoon, up: [0.9, 0, 0.4], under: [-0.4, -0.2, 0.8] })
  if (p.rest) cup(k, [spoon[0] + 0.1, spoon[1] + 0.06, spoon[2] + 0.12])
  else if (!held) ladle(k, [spoon[0] + 0.03, spoon[1] + 0.14, spoon[2] + 0.07], [p.strike * 74 + p.eat * 16 - p.wind * 40, p.eat * 60, 14 - p.eat * 74 + p.sad * 120 + wave(p, 4, 0.1) + p.hurt * 40], !p.strike && !p.sad)

  // And a bowl, already full
  const serving = toward([-0.36, 0.98, 0.94], [p.wind, [-0.36, 0.94, 0.72]], [p.strike, [-0.72, 0.92, 0.5]], [p.cast, [-0.4, 1.22, 0.98]], [p.hurt, [-0.44, 0.82, 0.86]], [p.joy, [-0.4, 1.2, 0.96]], [p.sad, [-0.3, 0.74, 0.86]], [held, [-0.42, 0.62, 0.84]], [open, [-0.34, 1.12, 1.06]])
  arm(k, { from: [-0.16, 1.12, 0.26], by: [-0.36, 1.12, 0.72], to: [serving[0], serving[1] - 0.15, serving[2] - 0.06], roll: 0.06, under: [0.6, -0.6, 0.3] })
  if (!held) bowlAt(k, p, serving, p.hurt * 24)

  // The free one
  const guest = toward([0.98, 0.76 + wave(p, 0.03, 0.3), 0.46], [p.wind, [0.86, 0.86, 0.4]], [p.strike, [0.96, 0.92, 0.2]], [p.cast, [1.06, 1.3, 0.56]], [p.joy, [1.02, 1.36 + wave(p, 0.08), 0.56]], [p.sad, [0.76, 0.6, 0.5]], [held, [0.8, 0.5, 0.5]], [p.rest, [-0.14, 1.12, 0.8]], [open, [1.1, 1.24, 0.6]])
  arm(k, { from: [0.18, 1.12, 0.24], by: p.rest ? [0.46, 1.2, 0.7] : [0.72, 1.28, 0.5], to: guest, roll: 0.13, under: [-0.3, -0.3, 0.8] })
}

// Always one arm free for a guest
export const inkeeper: Creature = {
  id: 'inkeeper', size: 1, gait: 'drift', head: { at: [0, 1.5, 0.06], r: 0.86 }, life: { nod: 0 },
  build(k, p) {
    const [ducked, open] = beats(p)
    const sit = Math.max(p.sleep, p.rest)
    const drop = sit * 0.14 + p.wind * 0.04 - p.joy * 0.03
    const heat = 1 + wave(p, 0.1, 0.1) + p.cast * 0.6 + p.joy * 0.3 + p.wind * 0.2 + open * 0.6 - ducked * 0.5 - p.sleep * 0.45 - p.sad * 0.35 - p.hurt * 0.3
    const sink = p.sleep * 0.3 + p.hurt * 0.2 + p.wind * 0.08 + p.sad * 0.05 + ducked * 0.8 - p.joy * 0.05 - p.cast * 0.05 - open * 0.06 + wave(p, 0.012, 0.1)
    const lid = Math.max(0, wave(p, 0.02, 0.2)) + p.cast * 0.16 + p.joy * 0.14 + open * 0.16

    k.at({ pos: [0, -drop, 0] }, () => {
      feet(k, p, sit)
      k.at({ pos: [0, FLOOR, p.strike * 0.1 - p.wind * 0.05], rot: [p.strike * 4 - p.wind * 5, 0, wave(p, 1.2) + p.walk * wave(p, 4) + p.hurt * 7] }, () => k.at({ pos: [0, -FLOOR, 0] }, () => {
        barrel(k, p, heat)
        if (!ducked) apron(k, p)

        k.at({ pos: [0, -sink, 0] }, () => k.at({ pos: [0, 1.1, 0], rot: [p.eat * 7 + p.sad * 8 + p.rest * 5 - p.cast * 7 - open * 8 + p.strike * 5, p.wind * 14 - p.strike * 12 + p.joy * wave(p, 8), wave(p, 1.8, 0.15) + p.sleep * 8 - p.hurt * 6] }, () => k.at({ pos: [0, -1.1 * 1.15 + 0.07, 0], scale: 1.15 }, () => {
          k.soft(0.14, () => {
            k.ball([0, 1.5, 0], [0.44, 0.38, 0.42], freckled)
            k.ball([0, 1.64, -0.16], [0.36, 0.3, 0.34], freckled)
            k.limb([0, 1.0, 0], [0, 1.3, 0.02], 0.34, 0.32, skin)
          })
          bow(k, p)
          if (!ducked) face(k, p, open || (p.joy === 1 ? 1 : 0))
          k.at({ pos: [0, 1.8, -0.06], rot: [-5, 0, 5 + p.hurt * 12 + p.sad * 6] }, () => pot(k, p, lid, p.hurt))
        })))

        if (ducked) return
        hands(k, p, open)
        if (p.strike) splash(k, p.strike)
      }))
    })
  },
}
