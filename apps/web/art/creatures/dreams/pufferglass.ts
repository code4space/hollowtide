import { multiply, rotate, type V2, type V3 } from '../../kit/math.ts'
import { beats } from '../../kit/poses.ts'
import { viewOf } from '../../kit/render.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
// A point on a round body, by heading and height in degrees
const spot = (heading: number, height: number, reach = 1): V3 => {
  const [h, v] = [(heading * TAU) / 360, (height * TAU) / 360]
  return [Math.sin(h) * Math.cos(v) * reach, Math.sin(v) * reach, Math.cos(h) * Math.cos(v) * reach]
}

interface Glass { rim: Material; deep: Material; body: Material; light: Material; streak: Material; bubble: Material; halo: Material; warm: Material; fire: Material; heart: Material }
const glow = { glow: true }
const CLEAR: Glass = {
  rim: paint('#a4ecc8', { gloss: 0.5 }), deep: paint('#23805f'), body: paint('#3dab7f', { gloss: 0.3 }), light: paint('#62c99b', { gloss: 0.3 }), streak: paint('#9ae6c0', { gloss: 0.4 }),
  bubble: paint('#d8ffe9', glow), halo: paint('#a9c667', glow), warm: paint('#ffb347', glow), fire: paint('#ffd968', glow), heart: paint('#fffbe0', glow),
}
// Frosted: nothing in it has an edge
const FROSTED: Glass = {
  rim: paint('#e6faef', { grain: 0.1 }), deep: paint('#a9dcc4', { grain: 0.14 }), body: paint('#bfe9d3', { grain: 0.14 }), light: paint('#d3f3e2', { grain: 0.12 }), streak: paint('#cdf0de', { grain: 0.1 }),
  bubble: paint('#d3f3e2', { grain: 0.1 }), halo: paint('#dff0cd', { grain: 0.12 }), warm: paint('#f6ecc6', glow), fire: paint('#ffeec2', glow), heart: paint('#fff8df', glow),
}
const shine = paint('#ffffff', glow)
const mist = paint('#dff3ea', { grain: 0.2 })
const lunch = paint('#7a5a3a')
const crackLine = paint('#f2fff8', glow)

const BUBBLES: readonly V3[] = [[0.42, 0.44, 0.055], [0.56, 0.2, 0.04], [0.3, 0.62, 0.035], [-0.12, 0.66, 0.04], [0.62, -0.12, 0.045], [-0.5, -0.42, 0.045], [0.34, -0.62, 0.035]]
const CRACK: readonly V2[] = [[0.1, 0.72], [0.22, 0.5], [0.1, 0.36], [0.28, 0.16], [0.44, 0.24]]
const toLine = ([x, y]: V2, [ax, ay]: V2, [bx, by]: V2) => {
  const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)
}

// Never quite round
const BULGE: V3 = [0.16, 0.12, -0.1]
const BULGE_SIZE = 0.89
interface Inside { heat: number; bob: V2; fog: number; meal: number; cracked: boolean }
// What shows through it, drawn flat towards whoever looks
function seenThrough(k: Rig, p: Pose, rot: V3, { heat, bob, fog, meal, cracked }: Inside, offset: V3, radius: V3) {
  const m = multiply(viewOf(p), rotate(rot))
  const glass = k.skin ? FROSTED : CLEAR
  const [bulgeU, bulgeV] = [0, 4].map((row) => BULGE.reduce((sum, value, i) => sum + value * m[row + i]!, 0)) as unknown as V2
  return paint(glass.body.color, glass.body.look, ([a, b, c]) => {
    const [x, y, z] = [offset[0] + a * radius[0], offset[1] + b * radius[1], offset[2] + c * radius[2]]
    const u = m[0]! * x + m[1]! * y + m[2]! * z
    const v = m[4]! * x + m[5]! * y + m[6]! * z
    const [reach, angle] = [Math.min(Math.hypot(u, v), Math.hypot(u - bulgeU, v - bulgeV) / BULGE_SIZE), (Math.atan2(v, u) * 360) / TAU]
    if (!k.skin && reach > 0.72 && reach < 0.85 && ((angle > 108 && angle < 150) || (angle > 157 && angle < 164))) return shine
    if (!k.skin && reach > 0.76 && reach < 0.84 && angle > -58 && angle < -24) return glass.streak
    if (reach > 0.94) return glass.rim
    if (cracked && CRACK.slice(1).some((to, i) => toLine([u, v], CRACK[i]!, to) < 0.028)) return crackLine
    if (fog && v < -0.1 + Math.sin(u * 7) * 0.07 + fog * 0.2) return mist
    if (meal && Math.hypot((u - 0.16) * 0.8, v + 0.02 - meal * 0.1) < 0.1) return lunch
    // A small flame, wider below
    const [fx, fy] = [u - 0.34 - bob[0], v + 0.47 - bob[1]]
    const from = Math.hypot(fx * (1 + clamp(fy, 0, 0.6) * 1.5), fy * (fy > 0 ? 0.72 : 1.15)) / heat
    if (from < 0.13) return glass.heart
    if (from < 0.25) return glass.fire
    if (from < 0.4) return glass.warm
    if (from < 0.52) return glass.halo
    if (!k.skin && BUBBLES.some(([bx, by, size]) => Math.hypot(u - bx, v - by) < size)) return glass.bubble
    if (!k.skin && Math.abs(v - 0.3 - Math.sin(u * 2.6 + 0.8) * 0.2) < 0.028 && u > -0.1) return glass.streak
    if (reach > 0.85) return glass.deep
    return v > 0.36 - u * 0.2 ? glass.light : null
  })
}

const spine = paint('#6fd0a5', { gloss: 0.4 }, ([, y]) => (y > 0.55 ? spineTip : null))
const spineTip = paint('#e6ffe9', { gloss: 0.5 })
const nub = paint('#d3f3e2', { grain: 0.1 })
const SPINES = count(30).map((i): V3 => {
  const height = 1 - ((i + 0.5) / 30) * 2
  const around = i * 2.39996 + 0.5
  const across = Math.sqrt(1 - height * height)
  return [Math.sin(around) * across, height, Math.cos(around) * across]
}).filter(([x, y, z]) => y > -0.8 && z * 0.94 + y * 0.12 < (Math.abs(x) > 0.55 ? 0.6 : 0.4))
const spines = (k: Rig, long: number) => {
  for (const [x, y, z] of SPINES) {
    if (k.skin) k.ball([x * 0.98, y * 0.98, z * 0.98], 0.055 + long * 0.22, nub)
    else k.limb([x * 0.94, y * 0.94, z * 0.94], [x * (1 + long), y * (1 + long), z * (1 + long)], 0.085, 0.014, spine)
  }
}

const finGlass = paint('#7fdcb4', { gloss: 0.4 }, ([x, y]) => (Math.abs(((Math.atan2(y, x + 0.12) * 5.4 + 20) % 1) - 0.5) < 0.13 ? finRib : null))
const finRib = paint('#d4ffe6', { gloss: 0.4 })
const softFin = paint('#cdf0de', { grain: 0.04 })
const PADDLE = smooth([[0, 0.09], [0.2, 0.26], [0.42, 0.25], [0.5, 0.05], [0.42, -0.16], [0.2, -0.18], [0, -0.08]], 3)
const FAN = smooth([[0, 0.1], [0.24, 0.32], [0.5, 0.44], [0.46, 0.16], [0.54, -0.04], [0.42, -0.2], [0.46, -0.42], [0.2, -0.28], [0, -0.1]], 3)
const CREST = smooth([[-0.24, 0], [-0.2, 0.16], [0, 0.3], [0.2, 0.26], [0.3, 0.12], [0.24, 0]], 3)

// Pressed in while it was still soft
const MARK_SIZE = 0.3
const stamped = paint('#a8ecca', { gloss: 0.3, contrast: 0.6 }, ([x, y]) => {
  const [u, v] = [x / MARK_SIZE, y / MARK_SIZE]
  if (Math.hypot(u, v) > 0.84) return stampEdge
  const body = Math.hypot((u + 0.14) / 0.5, v / 0.38) < 1
  const cheeks = Math.hypot(u + 0.3, v + 0.02) < 0.34
  const fluke = u > 0.28 && u < 0.66 && Math.abs(v) < (u - 0.2) * 0.9
  if (Math.hypot(u + 0.36, v - 0.14) < 0.1) return stamped
  return body || cheeks || fluke ? stampFish : null
})
const stampEdge = paint('#5cc295', { contrast: 0.7 })
const stampFish = paint('#1f6a5a')

const lip = paint('#ffb491', { gloss: 0.3 })
const insideMouth = paint('#7c3b34')
const cheek = paint('#ff9d6e')
const cloth = paint('#e9574f', {}, ([x, y, z]) => ((Math.floor(x * 4 + 40) + Math.floor(z * 4 + 40)) % 2 ? clothPale : y < -0.4 ? clothShade : null))
const clothPale = paint('#fff1dd')
const clothShade = paint('#b93f4a')
const puff = paint('#ffe9b8', glow)
const warmPuff = paint('#ffc766', glow)
const ember = paint('#ff9a3c', glow)
const starfish = paint('#ff9d7c', { grain: 0.12 })
const weed = paint('#5f9f7a', { grain: 0.1 })
const shell = paint('#fff1e4', { gloss: 0.2 }, ([x, y]) => (Math.abs(((Math.atan2(x, y + 0.2) * 5 + 20) % 1) - 0.5) < 0.12 ? shellLine : null))
const shellLine = paint('#e7b7a4')
const LEAF = smooth([[-0.05, 0.02], [0.05, 0.02], [0.1, -0.14], [0.04, -0.34], [-0.05, -0.32], [-0.08, -0.14]], 3)
const STARFISH: V2[] = count(10).map((i) => [Math.sin((i / 10) * TAU) * (i % 2 ? 0.1 : 0.24), Math.cos((i / 10) * TAU) * (i % 2 ? 0.1 : 0.24)])

// What a hundred years at sea leave on a thing
const flotsam = (k: Rig, p: Pose) => {
  k.at({ pos: spot(24, 58, 1.01), rot: [-34, 20, 12] }, () => k.plate(smooth(STARFISH, 2), 0.05, starfish, { round: 0.04 }))
  k.at({ pos: spot(96, 8, 1), rot: [0, 90, -20] }, () => k.plate(smooth([[0, -0.13], [0.15, 0], [0.12, 0.13], [0, 0.17], [-0.12, 0.13], [-0.15, 0]], 3), 0.05, shell, { round: 0.03 }))
  const strand = count(14).map((i) => spot(62 + i * 13, -4 + Math.sin(i * 1.1) * 7 - i * 0.8, 1.07))
  k.tube(strand, 0.055, 0.04, weed)
  for (const i of [1, 3, 5, 7, 9, 11, 13]) {
    const heading = 62 + i * 13
    k.at({ pos: strand[i]!, rot: [0, heading, 0] }, () => k.plate(LEAF, 0.03, weed, { rot: [wave(p, 6, i * 0.09), 0, (i % 4 === 1 ? 18 : -14)], round: 0.02 }))
  }
}

// Glass that worries about you
export const pufferglass: Creature = {
  id: 'pufferglass', size: 0.94, gait: 'drift', head: { at: [0, 0.98, 0.3], r: 0.72 }, life: { nod: 0 },
  build(k, p) {
    const [filling, full] = beats(p)
    const down = Math.max(p.sleep, p.rest)
    const swell = 1 + p.breath * 0.012 + p.wind * 0.14 + p.cast * 0.2 - p.strike * 0.08 - p.hurt * 0.06 - p.sad * 0.08 - p.sleep * 0.04 + filling * 0.22 + full * 0.42 + p.joy * 0.04
    const size = 0.63 * swell
    const hover = (0.32 + wave(p, 0.05, 0.1)) * (1 - down) + down * 0.13 - p.sad * 0.2 + p.joy * 0.2 - p.eat * 0.1 - full * 0.14
    const rot: V3 = [
      p.walk * 10 + p.eat * 16 + p.sad * 14 - p.strike * 16 - p.hurt * 40 - (p.joy === 1 ? 6 : p.joy * 66) - p.wind * 10 - full * 8 - filling * 4,
      12 + p.strike * 6 - p.wind * 8,
      -7 + wave(p, 3) + p.walk * wave(p, 7) + p.hurt * 10 + p.sleep * 12 + p.sad * 6 - full * 4,
    ]
    const heat = clamp(0.72 + wave(p, 0.05, 0.3) + p.wind * 0.26 + p.cast * 0.42 + p.joy * 0.2 - p.sad * 0.36 - p.sleep * 0.42 - p.hurt * 0.3 - p.strike * 0.12 + filling * 0.2 + full * 0.34, 0.35, 1.5)
    const inside: Inside = {
      heat, bob: [wave(p, 0.04, 0.2), wave(p, 0.05) + p.walk * 0.03], fog: p.sad ? 0.9 : 0, meal: p.eat === 1 ? 1 : 0, cracked: p.hurt === 1,
    }
    if (down) {
      k.box([0, 0.06, -0.04], [0.56, 0.06, 0.46], 0.05, cloth, [0, 34, 0])
    }
    k.at({ pos: [0, hover + size, p.strike * 0.16 - p.wind * 0.08], rot }, () => k.at({ scale: size }, () => {
      const through = (offset: V3, radius: V3) => seenThrough(k, p, rot, inside, offset, radius)
      k.soft(0.1, () => {
        k.ball([0, 0, 0], [1, 0.95 + p.strike * 0.03, 1 + p.strike * 0.08], through([0, 0, 0], [1, 0.95, 1]))
        k.ball(BULGE, BULGE_SIZE, through(BULGE, [BULGE_SIZE, BULGE_SIZE, BULGE_SIZE]))
      })
      spines(k, 0.13 + p.wind * 0.08 + p.cast * 0.14 + filling * 0.08 + full * 0.16 - down * 0.06 - p.sad * 0.05)
      k.at({ pos: [0, -0.93, 0], rot: [90, 0, 0] }, () => k.plate(count(20).map((i): V2 => [Math.cos((i / 20) * TAU) * MARK_SIZE, Math.sin((i / 20) * TAU) * MARK_SIZE]), 0.08, stamped, { round: 0.03 }))

      const fin = k.skin ? softFin : finGlass
      const beat = wave(p, 16, 0.1) + p.walk * wave(p, 26, 0.2)
      k.both((side) => k.at({ pos: [0.9, -0.12, 0.12], rot: [0, 24 + beat * side * 0.4 + p.strike * 30, -8 + beat + p.joy * 44 + p.cast * 26 + full * 20 - p.sad * 34 - down * 26 - p.hurt * 20] }, () =>
        k.plate(PADDLE.map(([x, y]): V2 => [x * 1.02, y * 1.02]), 0.05, fin, { round: 0.03 })))
      k.at({ pos: [0.02, 0.04, -0.9], rot: [0, 70 + wave(p, 14, 0.25) + p.walk * wave(p, 20), 12 + p.joy * 14 - p.sad * 26 - down * 8], scale: 1.75 }, () => k.plate(FAN, 0.05, fin, { round: 0.03 }))
      k.at({ pos: [0.04, 0.9, -0.1], rot: [0, 90, 0] }, () => k.plate(CREST, 0.05, fin, { round: 0.03 }))
      if (k.skin) flotsam(k, p)

      const shy = p.special || p.strike ? 0 : 1
      k.both((side) => {
        const at = spot(27, 14, 1.0)
        const style = p.rest || full ? 'calm' : 'round'
        if (filling) k.line([spot(18, 12, 1.03), spot(27, 17, 1.03), spot(36, 12, 1.03)], '#123f3a', spot(27, 14), 2)
        else k.eye(at, [at[0], 0.06, at[2]], [0.18, 0.225], { style, iris: '#a4581c', white: '#fffdf2', dark: '#14302e', look: [shy * 0.35 * side, p.sad ? -0.7 : p.eat ? -0.5 : -0.1] })
        const worry = p.strike || full ? -3 : 2.5 + p.sad * 3 + p.hurt * 2
        k.line([spot(20, 32 + worry, 1.03), spot(32, 32 - worry, 1.03)], '#14493d', spot(26, 30), 1)
        if (p.joy || p.eat) k.ball(spot(38, -6, 0.98), [0.1, 0.055, 0.04], cheek, [0, 38, 0])
      })
      const open = p.strike * 0.12 + p.hurt * 0.03 + (p.eat && p.eat < 1 ? 0.06 : 0) + (p.joy === 1 ? 0.05 : 0)
      k.at({ pos: spot(0, -9, 1.0), scale: 1 + open * 2 - filling * 0.2 - full * 0.25 }, () => {
        k.ring([0, 0, 0.03 + open * 0.12], 0.085 + open * 0.3, 0.05, lip, [90, 0, 0])
        k.ball([0, 0, 0], [0.075 + open * 0.3, 0.07 + open * 0.3, 0.05], insideMouth)
      })
      if (p.strike) breathOut(k, p.strike)
      k.wear([0, 0, 0], 1)
    }))
  },
}

// Everything it has been keeping since noon
function breathOut(k: Rig, strength: number) {
  k.at({ pos: [0, -0.15, 1.02], rot: [0, -40, 0] }, () => {
    k.soft(0.1, () => {
      k.limb([0, 0, 0], [0, 0.02, 0.5 + strength * 0.5], 0.05, 0.17, puff)
      for (const [x, y, z, r] of [[0, 0.17, 0.62, 0.15], [0.05, -0.16, 0.58, 0.15], [0, 0.02, 1, 0.2], [0, 0.24, 0.92, 0.13], [0, -0.24, 0.96, 0.14]] as const) k.ball([x, y * strength, z * (0.45 + strength * 0.55)], r * (0.6 + strength * 0.4), z > 0.8 ? warmPuff : puff)
    })
    for (const [y, z] of [[0.42, 0.7], [-0.4, 0.72], [0.4, 1.16], [-0.06, 1.34], [-0.44, 1.14]] as const) k.ball([0, y * strength, z * (0.4 + strength * 0.6)], 0.055, ember)
  })
}
