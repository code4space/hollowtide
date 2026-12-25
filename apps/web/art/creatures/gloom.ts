import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, tint, wave, type Creature } from '../kit/rig.ts'

// Moth antenna: fine barbs on both sides of an arching stem
function comb(length: number, droop: number, barb: number, teeth = 7): V2[] {
  const stem = (t: number): V2 => [length * t, length * (0.75 * t - droop * t * t)]
  const edge = (side: 1 | -1) => Array.from({ length: teeth * 2 + 1 }, (_, i): V2 => {
    const t = i / (teeth * 2)
    const [x, y] = stem(t)
    const lean = Math.atan2(0.75 - 2 * droop * t, 1)
    const reach = i % 2 ? barb * (1.05 - t * 0.7) : 0.014
    return [x - Math.sin(lean) * reach * side, y + Math.cos(lean) * reach * side]
  })
  return [...edge(1), ...edge(-1).reverse()]
}

const moon = paint('#ffe7a3', { glow: true })
const moonDust = paint('#ffe7a3')
const feeler = paint('#dccbf2')
const ink = '#4a3670'

const hood = paint('#5f4fa6', {}, ([x, y, z]) => (y > -0.3 && Math.hypot((((Math.atan2(x, z) + 6.6) * 1.9) % 1) - 0.5, (y - 0.42) * 1.3) < 0.17 ? hem : null))
const hem = paint('#b9a7ea')
const mopeFur = paint('#a796cc', { grain: 0.1 }, ([, y]) => (y < 0.5 && Math.abs((y * 2.6 + 9) % 1) < 0.3 ? hood : null))
const mopeFace = paint('#ecdff6')
const mopeWing = paint('#7f6fb8', {}, ([x, y]) => {
  const spot = Math.hypot(x - 0.52, y + 0.4)
  return spot < 0.12 ? moonDust : spot < 0.2 ? hood : Math.hypot(x - 0.3, y + 0.3) > 0.56 ? hem : null
})

// Droopy moth child under a hood several sizes too big
const mopewing: Creature = {
  id: 'mopewing', size: 0.82, head: { at: [0.05, 1.32, 0.1], r: 0.84 },
  build(k, p) {
    const droop = wave(p, 5) + p.strike * 58 + p.cast * 46 - p.wind * 16 - p.hurt * 10
    k.both(() => {
      k.plate(smooth([[0, 0.08], [0.46, 0.12], [0.84, -0.14], [0.86, -0.56], [0.56, -0.84], [0.18, -0.6]]), 0.05, mopeWing, { pos: [0.16, 0.94, -0.26], rot: [8, 16, droop - 4] })
      k.ball([0.18, 0.09, 0.16], [0.13, 0.09, 0.17], hood)
      k.limb([0.3, 0.72, 0.2], [0.1, 0.6 + p.cast * 0.34, 0.44 + p.strike * 0.16], 0.09, 0.08, mopeFace)
    })
    k.ball([0, 0.48, 0], [0.4, 0.44, 0.38], mopeFur)
    k.ball([0, 1.14, 0.2], [0.47, 0.42, 0.4], mopeFace)
    k.soft(0.18, () => {
      k.ball([0, 1.32, -0.08], [0.66, 0.6, 0.6], hood)
      k.ball([0, 1.6, 0.28], [0.52, 0.28, 0.36], hood)
      k.tube([[0, 1.8, -0.2], [0.12, 2.06, -0.44], [0.4, 2.1, -0.66], [0.66 + wave(p, 0.03), 1.84 + p.strike * 0.2, -0.76]], 0.34, 0.1, hood)
    })
    k.ball([0.72 + wave(p, 0.05), 1.62 + p.strike * 0.3, -0.78], [0.13, 0.18, 0.13], moon)
    k.ring([0, 1.17, 0.27], 0.49, 0.12, hem, [110, 0, 0])
    k.both(() => {
      k.plate(comb(0.72, 0.95, 0.13, 6), 0.03, feeler, { pos: [0.3, 1.72, 0.36], rot: [0, 24, wave(p, 6, 0.15) - 6 - p.hurt * 16], round: 0.012 })
      k.eye([0.21, 1.12, 0.59], [0.32, 0.02, 1], [0.14, 0.2], { style: 'sleepy', iris: '#8a5bd0', look: [0, -0.3], tilt: -20 })
      k.line([[0.1, 1.36, 0.58], [0.26, 1.31, 0.56]], ink)
    })
    k.line([[-0.07, 0.9, 0.56], [0, 0.94, 0.58], [0.07, 0.9, 0.56]], ink)
  },
}

const veil = paint('#6d5fb0')
const train = paint('#6d5fb0', {}, ([x, y]) => (y < -0.72 + Math.abs(Math.sin(x * 9)) * 0.1 || (Math.round(x * 9) % 2 === 0 && Math.round(y * 9) % 2 === 0) ? lace : null))
const lace = paint('#a99ad8')
const widowFace = paint('#ecdff6', {}, ([x, y]) => (y < -0.34 ? null : y < -0.16 ? lace : (Math.round(x * 7) + Math.round(y * 7)) % 2 === 0 ? sheer : veiled))
const veiled = paint(tint('#ecdff6', '#6a5c9e', 0.3))
const sheer = paint(tint('#ecdff6', '#6a5c9e', 0.52))
const ruff = paint('#d9ccf0', { grain: 0.1 })
const gown = paint('#8c7cc0', {}, ([, y]) => (Math.abs((y * 7) % 1) < 0.24 ? ruff : null))
const crest = paint('#a99ad8', {}, ([x, y]) => (Math.abs(((Math.atan2(x, y + 0.1) * 3.2 + 9.5) % 1) - 0.5) < 0.14 || y < 0.1 ? veil : null))
const night = paint('#3d3372')
// Dark outside with a moon eye, pale lining inside
const cloak = paint('#54469a', {}, ([x, y, z]) => {
  const spot = Math.hypot((x - 0.44) * 1.1, (y + 0.92) * 0.9)
  if (Math.hypot(x * 0.55, y) > 1.24) return hem
  if (z > 0) return Math.abs((Math.atan2(x, -y) * 7 + 9) % 1) < 0.2 ? hem : lining
  if (spot < 0.1) return moonDust
  if (spot < 0.19) return night
  if (spot < 0.25) return hem
  return Math.abs((Math.atan2(x, -y) * 7 + 9) % 1) < 0.14 ? night : null
})
const lining = paint('#8778c4')
const lapel = paint('#54469a', {}, ([x, y]) => (y < -1.08 || x < 0.1 - y * 0.12 ? hem : Math.abs((x * 5 + y * 0.6 + 9) % 1) < 0.16 ? night : null))

// Moth widow, wings folded round her like a mourning cloak
const dolemoth: Creature = {
  id: 'dolemoth', size: 0.93, head: { at: [0, 2.05, 0.1], r: 0.66 },
  build(k, p) {
    const open = p.cast * 82 + p.strike * 62 - p.wind * 8 + p.hurt * 12 + wave(p, 2)
    k.tube([[0, 1.4, 0], [0, 0.95, 0.03], [0, 0.55, 0], [0, 0.16, -0.12 + wave(p, 0.04)]], 0.32, 0.1, gown)
    k.both(() => {
      k.plate(smooth([[-0.04, 0.06], [0.36, 0.04], [0.62, -0.5], [0.96, -1.3], [0.66, -1.24], [0.44, -1.48], [0.22, -1.3], [0.0, -1.4]]), 0.05, cloak, { pos: [0.03, 1.46, -0.3], rot: [6 - p.strike * 12, -26 + open * 0.5, open * 0.75 + 2] })
      k.plate(smooth([[0, 0.02], [0.24, -0.08], [0.56, -0.66], [0.8, -1.26], [0.46, -1.16], [0.24, -1.32], [0.1, -0.7]]), 0.05, lapel, { pos: [0.24, 1.46, 0.2], rot: [-10, -40 + open * 0.6, open * 0.55 - 6] })
      k.ball([0.1, 1.08 + p.cast * 0.34, 0.36 + p.strike * 0.2], [0.09, 0.1, 0.09], ruff)
    })
    k.ball([0, 1.48, 0.04], [0.44, 0.19, 0.38], ruff)
    k.plate(smooth([[-0.2, 0], [-0.46, 0.42], [-0.26, 0.6], [0, 0.7], [0.26, 0.6], [0.46, 0.42], [0.2, 0]]), 0.05, crest, { pos: [0, 2.06, -0.12], rot: [-12, 0, 0] })
    k.ball([0, 1.88, 0.18], [0.35, 0.36, 0.32], widowFace)
    k.soft(0.14, () => {
      k.ball([0, 2.02, 0.02], [0.41, 0.35, 0.34], veil)
      k.limb([0, 2.0, -0.12], [0, 1.6, -0.24], 0.33, 0.3, veil)
    })
    k.plate(smooth([[-0.26, 0.1], [0.26, 0.1], [0.44, -0.62], [0.3, -0.8], [0.15, -0.7], [0, -0.86], [-0.15, -0.7], [-0.3, -0.8], [-0.44, -0.62]], 3), 0.05, train, { pos: [0, 1.82, -0.42], rot: [10 + p.strike * 14 + wave(p, 3), 0, 0], round: 0.03 })
    k.both(() => {
      k.plate(comb(0.74, 0.92, 0.12), 0.03, feeler, { pos: [0.14, 2.24, 0.28], rot: [0, 28, wave(p, 5, 0.1) - 4 - p.hurt * 16 + p.cast * 22], round: 0.012 })
      k.eye([0.16, 1.86, 0.485], [0.3, -0.05, 1], [0.11, 0.16], { style: 'sleepy', iris: '#8a5bd0', look: [0, -0.4], tilt: -16 })
    })
    k.ball([0, 2.24, 0.33], [0.07, 0.11, 0.05], moon)
    k.line([[-0.05, 1.64, 0.46], [0, 1.67, 0.47], [0.05, 1.64, 0.46]], ink)
  },
}

const lead = '#352a63'
const [violet, indigo, teal, rose, amber] = ['#8f62e6', '#5f6fdc', '#4fb0bd', '#ec86b0', '#ffd070'].map((color) => paint(color, { gloss: 0.12, contrast: 0.75 }))
type Pane = readonly [x: number, y: number, color: typeof violet]
// Leaded panes round one rose window
const glass = (center: V2, size: number, seeds: Pane[]) => paint(lead, {}, ([x, y]) => {
  const [dx, dy] = [x - center[0], y - center[1]]
  const r = Math.hypot(dx, dy) / size
  const petal = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1
  if (r < 0.34) return amber!
  if (r < 0.48 || (r < 1 && Math.abs(petal - 0.5) > 0.5 - 0.1 / r)) return null
  if (r < 1) return rose!
  if (r < 1.16) return null
  const near = seeds.map((seed) => ({ d: Math.hypot(x - seed[0], y - seed[1]), color: seed[2] })).sort((a, b) => a.d - b.d)
  return near[1]!.d - near[0]!.d < 0.07 ? null : near[0]!.color!
})
const upperGlass = glass([0.98, 0.56], 0.3, [[0.24, 0.16, violet], [0.56, 0.5, teal], [0.6, 0.02, indigo], [0.92, 1.0, violet], [1.34, 1.1, indigo], [1.5, 0.66, teal], [1.2, 0.08, violet]])
const lowerGlass = glass([0.62, -0.44], 0.2, [[0.16, -0.16, indigo], [0.5, -0.1, violet], [0.96, -0.24, teal], [0.34, -0.72, teal], [0.84, -0.84, indigo], [0.64, -1.14, violet]])
const ivory = paint('#f3ebe2', { grain: 0.06 })
const mask = paint('#fbf5ee', {}, ([x, y, z]) => (z > 0 && Math.abs(x) < 0.12 && y > 0.3 ? mauve : null))
const mauve = paint('#a58fd6')
const robe = paint('#f3ebe2', {}, ([x, , z]) => (Math.abs(((Math.atan2(x, z) * 1.6 + 11) % 1) - 0.5) < 0.2 ? mauve : null))
const pipe = paint('#e2b457', { gloss: 0.4 }, ([, y, z]) => (y > 1 ? hollow : z < 0 && y > 0.5 && y < 0.66 ? hollow : null))
const hollow = paint(lead)

// Pale cathedral moth: organ pipes for a crown, stained glass for wings
const requimoth: Creature = {
  id: 'requimoth', size: 1, head: { at: [0, 2.0, 0.15], r: 0.85 },
  build(k, p) {
    const beat = wave(p, 6) + p.wind * 20 - p.strike * 34 - p.cast * 10 + p.hurt * 22
    const hang = wave(p, 0.05, 0.2)
    k.both(() => {
      k.at({ pos: [0.16, 1.45, -0.14], rot: [-6, 14 + beat, beat * 0.3] }, () => {
        k.plate(smooth([[0, -0.06], [0.1, 0.24], [0.7, 0.92], [1.36, 1.26], [1.62, 0.96], [1.42, 0.32], [1.04, -0.02], [0.5, -0.12]]), 0.05, upperGlass)
        k.plate(smooth([[0, 0.06], [0.6, -0.02], [1.0, -0.3], [0.94, -0.78], [0.66, -1.34], [0.5, -0.92], [0.16, -0.5]]), 0.05, lowerGlass, { pos: [0, 0, -0.07] })
      })
      k.limb([0.38, 1.24, 0.14], [0.08, 1.04 + p.cast * 0.5, 0.48 + p.strike * 0.2], 0.075, 0.075, ivory)
    })
    k.tube([[0, 1.24, 0], [0, 0.84, 0.06], [hang, 0.44, 0], [hang * 2, 0.06, -0.24]], 0.36, 0.05, robe)
    k.soft(0.1, () => {
      k.ball([0, 1.44, 0.02], [0.46, 0.22, 0.4], ivory)
      k.both(() => k.ball([0.18, 1.32, 0.26], [0.17, 0.17, 0.14], ivory))
      k.ball([0, 1.22, 0.32], [0.13, 0.17, 0.11], ivory)
    })
    for (const [i, height] of [0.34, 0.5, 0.66, 0.84, 0.66, 0.5, 0.34].entries()) {
      const x = (i - 3) * 0.155
      const top: V3 = [x * 1.4, 2.0 + height + p.cast * 0.1 * (i % 2), -0.24]
      k.limb([x, 1.8, -0.18], top, 0.06, 0.075, pipe)
      k.ring(top, 0.075, 0.028, pipe, [0, 0, -x * 26])
    }
    k.ball([0, 1.88, 0.16], [0.38, 0.36, 0.33], mask)
    k.both(() => {
      k.plate(comb(0.7, 0.55, 0.1), 0.03, ivory, { pos: [0.2, 2.1, 0.32], rot: [0, 8, wave(p, 5, 0.1) - 14 - p.hurt * 20], round: 0.012 })
      k.eye([0.17, 1.86, 0.475], [0.35, -0.02, 1], [0.12, 0.17], { style: 'calm', iris: '#8f62e6', dark: '#2c1f52', tilt: -14 })
    })
    k.line([[-0.06, 1.65, 0.45], [0, 1.63, 0.46], [0.06, 1.65, 0.45]], ink)
  },
}

const plum = paint('#7d4a84', { gloss: 0.2 }, ([x, y, z]) => (y < -0.1 && z > -0.3 ? belly : Math.hypot(((x + z) * 3 + 9) % 1 - 0.5, (y * 3.4 + 9) % 1 - 0.5) < 0.2 && y > 0.3 ? bruise : null))
const bruise = paint('#5c3368')
const belly = paint('#eab7a4')
const web = paint('#c0628e', {}, ([x, y]) => (Math.abs((Math.atan2(y, x) * 4 + 9) % 1) < 0.2 ? bruise : null))
const maw = paint('#3a1738')
const tooth = paint('#fff4da')
const brass = paint('#d7a144', { gloss: 0.4 })
const lamp = paint('#d9ff8a', { glow: true })

// Floating anglerfish fry, all underbite and one small lamp
const lurelet: Creature = {
  id: 'lurelet', size: 0.82, head: { at: [0, 1.15, 0.3], r: 0.85 },
  build(k, p) {
    const lift = 0.3 + wave(p, 0.05)
    const gape = p.wind * 0.12 - p.strike * 0.05 + p.cast * 0.06
    const nod = wave(p, 0.05, 0.2) + p.strike * 0.2
    k.at({ pos: [0, lift, 0] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.82, -0.05], [0.56, 0.5, 0.6], plum)
        k.limb([0, 0.74, -0.5], [wave(p, 0.08), 0.8, -0.86], 0.3, 0.1, plum)
      })
      k.ball([0, 0.68 - gape, 0.34], [0.5, 0.18, 0.4], maw)
      k.soft(0.1, () => {
        k.ball([0, 0.46 - gape, 0.26], [0.6, 0.26, 0.56], belly)
        k.ball([0, 0.52 - gape, 0.62], [0.42, 0.18, 0.26], belly)
      })
      k.both(() => {
        k.cone([0.36, 0.56 - gape, 0.66], [0.42, 0.96 - gape, 0.7], 0.1, tooth)
        k.cone([0.15, 0.6 - gape, 0.82], [0.15, 0.78 - gape, 0.84], 0.07, tooth)
        k.plate(smooth([[0, 0.06], [0.3, 0.22], [0.52, 0.04], [0.42, -0.1], [0.46, -0.28], [0.2, -0.16]]), 0.04, web, { pos: [0.52, 0.66, -0.05], rot: [0, 28, wave(p, 16) - 10 - p.strike * 30 + p.cast * 30] })
        k.eye([0.27, 1.0, 0.45], [0.4, 0.22, 1], [0.15, 0.17], { style: 'bold', iris: '#e0a63a', tilt: 6 })
        k.limb([0.16, 1.2, 0.44], [0.36, 1.24, 0.33], 0.055, 0.045, bruise)
      })
      k.plate([[0, 0], [-0.14, 0.34], [-0.26, 0.14], [-0.42, 0.42], [-0.5, 0.1], [-0.66, 0.24], [-0.62, -0.06]], 0.04, web, { pos: [0, 1.2, 0.02], rot: [0, -90, 0] })
      k.plate([[0, 0], [0.34, 0.36], [0.26, 0.08], [0.44, -0.06], [0.24, -0.12], [0.26, -0.38]], 0.04, web, { pos: [wave(p, 0.08), 0.8, -0.86], rot: [0, 90 + wave(p, 20), 0] })
      k.tube([[0, 1.26, 0.1], [0, 1.58, 0.06], [0, 1.82, 0.2], [nod * 0.4, 1.96, 0.46], [nod * 0.8, 1.95, 0.74], [nod, 1.8, 0.95]], 0.065, 0.035, bruise)
      k.at({ pos: [nod, 1.78, 0.96], rot: [0, 0, nod * 90] }, () => {
        k.cone([0, -0.04, 0], [0, 0.1, 0], 0.15, brass)
        k.ball([0, -0.2, 0], 0.13 + p.cast * 0.06, lamp)
        k.ball([0, -0.35, 0], [0.09, 0.04, 0.09], brass)
        k.both(() => k.limb([0.14, -0.05, 0.06], [0.1, -0.34, 0.05], 0.022, 0.022, brass))
      })
    })
  },
}

const hide = paint('#643a70', { gloss: 0.2, grain: 0.06 }, ([x, y, z]) => (Math.hypot(((x * 2 + z) * 2 + 9) % 1 - 0.5, (y * 3 + z + 9) % 1 - 0.5) < 0.22 && y > -0.2 ? bruise : null))
const gullet = paint('#d9447a', { glow: true })
const jawSkin = paint('#e3a798', { grain: 0.06 }, ([, y, z]) => (y < -0.3 && z < 0.5 ? hide : null))
const crowd: { stem: V3; tip: V3; coat: string }[] = [
  { stem: [0, 1.5, 0.2], tip: [0, 2.12, 0.7], coat: '#f2c15e' }, { stem: [0.3, 1.48, 0], tip: [0.52, 2.22, 0.3], coat: '#6fb7c8' },
  { stem: [-0.3, 1.48, 0], tip: [-0.56, 2.14, 0.34], coat: '#e07a8e' }, { stem: [0.16, 1.5, -0.3], tip: [0.24, 2.52, -0.1], coat: '#e07a8e' },
  { stem: [-0.16, 1.5, -0.3], tip: [-0.24, 2.46, -0.06], coat: '#a58fd6' }, { stem: [0.5, 1.36, -0.3], tip: [0.94, 2.0, -0.2], coat: '#f2c15e' },
  { stem: [-0.5, 1.36, -0.3], tip: [-0.92, 1.96, -0.16], coat: '#6fb7c8' },
]
const doll = paint('#fff2b8', { glow: true })

// Walking jaw under a false crowd of little lantern people
const anglurk: Creature = {
  id: 'anglurk', size: 0.94, head: { at: [0, 1.15, 0.45], r: 1.1 },
  build(k, p) {
    const gape = wave(p, 2) + p.wind * 14 - p.strike * 14 + p.cast * 8 - p.hurt * 10
    k.soft(0.2, () => {
      k.ball([0, 0.62, -0.35], [0.74, 0.5, 0.6], hide)
      k.tube([[0, 0.66, -0.7], [wave(p, 0.06), 0.62, -1.1], [wave(p, 0.14), 0.78, -1.4]], 0.42, 0.12, hide)
    })
    k.plate([[0, 0], [0.42, 0.5], [0.34, 0.16], [0.6, 0.06], [0.34, -0.1], [0.4, -0.42]], 0.05, web, { pos: [wave(p, 0.14), 0.78, -1.36], rot: [0, 90 + wave(p, 18), 0] })
    k.ball([0, 0.72, 0.2], [0.76, 0.4, 0.62], maw)
    k.ball([0, 0.78, 0.36], [0.3, 0.2 + p.cast * 0.1, 0.3], gullet)
    k.soft(0.14, () => {
      k.ball([0, 0.36, 0.26], [0.94, 0.32, 0.8], jawSkin)
      k.ball([0, 0.46, 0.72], [0.74, 0.24, 0.44], jawSkin)
    })
    k.both(() => {
      for (const [x, z, h] of [[0.12, 1.08, 0.3], [0.36, 1.0, 0.46], [0.6, 0.82, 0.32], [0.76, 0.52, 0.4], [0.84, 0.2, 0.26]] as const) k.cone([x, 0.56, z], [x * 1.05, 0.6 + h, z + 0.02], 0.1, tooth)
      k.plate(smooth([[0, 0.1], [0.36, 0.2], [0.62, -0.02], [0.66, -0.34], [0.46, -0.24], [0.34, -0.36], [0.2, -0.2]]), 0.06, web, { pos: [0.8, 0.4, -0.05], rot: [0, 10, wave(p, 5) - p.strike * 16 + p.wind * 10] })
    })
    k.at({ pos: [0, 0.9, -0.5], rot: [-gape, 0, 0] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.36, 0.36], [0.82, 0.4, 0.72], hide)
        k.both(() => k.ball([0.4, 0.62, 0.7], [0.24, 0.2, 0.22], hide))
      })
      k.both(() => {
        for (const [x, z, h] of [[0.1, 1.02, 0.2], [0.3, 0.96, 0.3], [0.52, 0.8, 0.2], [0.68, 0.56, 0.26]] as const) k.cone([x, 0.18, z], [x, 0.18 - h, z + 0.04], 0.08, tooth)
        k.eye([0.42, 0.66, 0.9], [0.35, 0.2, 1], [0.13, 0.12], { style: 'angry', iris: '#ff9d3c', white: '#ffe7a3' })
      })
      for (const [i, { stem, tip, coat }] of crowd.entries()) {
        const [x, y, z]: V3 = [tip[0] + wave(p, 0.05, i * 0.17), tip[1] - 0.9 + wave(p, 0.04, i * 0.23) + p.cast * 0.08, tip[2] + 0.5]
        k.tube([[stem[0], stem[1] - 0.9, stem[2] + 0.5], [(stem[0] + x) / 2 + stem[0] * 0.3, (stem[1] - 0.9 + y) / 2, (stem[2] + 0.5 + z) / 2 - 0.08], [x, y - 0.12, z]], 0.045, 0.03, bruise)
        k.cone([x, y - 0.06, z], [x, y + 0.12, z], 0.13, paint(coat))
        k.ball([x, y + 0.14, z], 0.115, doll)
        for (const side of [-1, 1]) k.eye([x + side * 0.05, y + 0.15, z + 0.1], [side * 0.2, 0, 1], [0.028, 0.04], { style: 'dot', white: '#3a1738', dark: '#3a1738' })
      }
    })
  },
}

const wood = paint('#bba791', {}, ([x, y, z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 1.5 + y * 2.2)) < 0.17 ? bark : null))
const bleached = paint('#d8c8b2')
const bark = paint('#80697a')
const socket = paint('#2e2547')
const ghost = paint('#a8f5d4', { glow: true })
const leaf = paint('#7fb069')
const petal = paint('#fbeef4')
const splinter: V2[] = [[-0.13, 0], [-0.1, 0.3], [-0.02, 0.5], [0.05, 0.34], [0.12, 0.38], [0.14, 0]]
const spray = smooth([[0, 0], [0.12, 0.12], [0.3, 0.1], [0.16, -0.02]])

// Driftwood wolf, hollow but for the pale light between its ribs
const hollowulf: Creature = {
  id: 'hollowulf', size: 0.97, head: { at: [0, 1.7, 0.9], r: 0.74 },
  build(k, p) {
    const step = p.strike * 0.34 - p.wind * 0.16
    const glow = wave(p, 0.02) + p.cast * 0.07 - p.hurt * 0.06
    k.ball([0, 1.0, -0.14], [0.25 + glow, 0.28 + glow, 0.5], ghost)
    k.tube([[0, 1.42, 0.5], [0, 1.4, 0.1], [0, 1.36, -0.3], [0, 1.28, -0.84]], 0.14, 0.14, wood)
    k.limb([0, 0.62, 0.42], [0, 0.72, -0.44], 0.08, 0.06, bark)
    k.both((side) => {
      for (const [i, z] of [0.2, -0.13, -0.44].entries()) k.tube([[0.05, 1.42, z], [0.36 - i * 0.03, 1.26, z], [0.42 - i * 0.05, 0.96, z + 0.05], [0.08, 0.68, z + 0.12]], 0.05, 0.036, bleached)
      k.ball([0.27, 1.1, 0.58], [0.19, 0.38, 0.2], wood)
      k.ball([0.24, 1.06, -0.84], [0.2, 0.34, 0.24], wood)
      k.tube([[0.29, 0.9, 0.56], [0.31, 0.5, 0.48 + step * side * 0.5], [0.3, 0.12, 0.58 + step * side]], 0.14, 0.07, wood)
      k.tube([[0.28, 0.88, -0.86], [0.3, 0.52, -1.1 - step * side * 0.5], [0.3, 0.12, -0.94 - step * side]], 0.16, 0.07, wood)
      for (const toe of [-0.1, 0, 0.1]) {
        k.cone([0.3 + toe * 0.4, 0.09, 0.6 + step * side], [0.3 + toe * 1.4, 0.03, 0.8 + step * side], 0.07, bark)
        k.cone([0.3 + toe * 0.4, 0.09, -0.92 - step * side], [0.3 + toe * 1.4, 0.03, -0.72 - step * side], 0.07, bark)
      }
      k.ring([0.43, 1.12, -0.86], 0.09, 0.035, bark, [0, 0, 90])
      k.ball([0.42, 1.12, -0.86], [0.05, 0.08, 0.08], ghost)
    })
    k.limb([0, 1.3, 0.52], [0, 1.6, 0.76], 0.25, 0.24, wood)
    k.ball([0, 0.98, 0.62], [0.2, 0.26, 0.16], socket)
    k.ball([0, 0.98, 0.72], [0.1 + glow, 0.15 + glow, 0.1], ghost)
    k.ring([0, 0.99, 0.72], 0.19, 0.05, bleached, [84, 0, 0])
    for (const [x, y, z, h] of [[0, 1.9, 0.62, 0.5], [0.2, 1.74, 0.5, 0.52], [-0.2, 1.74, 0.5, 0.52], [0, 1.62, 0.36, 0.5], [0.26, 1.46, 0.4, 0.46], [-0.26, 1.46, 0.4, 0.46]] as const) {
      k.cone([x, y - 0.1, z], [x * 2.1, y + h * 0.62 + p.cast * 0.08 + wave(p, 0.015, x), z - h], 0.14, y > 1.7 ? wood : bark)
    }
    k.at({ pos: [0, 1.62, 0.76], rot: [-p.cast * 46 + p.strike * 8 - p.wind * 10, 0, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.08, 0.1], [0.32, 0.27, 0.32], wood)
        k.limb([0, 0.02, 0.28], [0, -0.07, 0.78], 0.19, 0.11, wood)
      })
      k.limb([0, -0.14, 0.2], [0, -0.23 - p.strike * 0.14 - p.cast * 0.12, 0.64], 0.13, 0.07, bark)
      k.ball([0, -0.0, 0.88], [0.08, 0.06, 0.06], socket)
      k.both(() => {
        k.plate(splinter, 0.08, wood, { pos: [0.2, 0.24, 0], rot: [-16 - p.hurt * 44, 20, -16] })
        k.ball([0.19, 0.11, 0.35], [0.12, 0.09, 0.08], socket)
        k.limb([0.07, 0.15, 0.44], [0.29, 0.3, 0.3], 0.05, 0.045, bark)
        k.eye([0.2, 0.12, 0.45], [0.5, 0.08, 1], [0.12, 0.11], { style: 'angry', iris: '#4fcfa4', white: '#d8ffef', dark: '#2e2547' })
        k.cone([0.09, -0.12, 0.7], [0.1, -0.27, 0.72], 0.04, tooth)
      })
    })
    k.at({ pos: [0.3, 1.5, 0.52], rot: [0, 40, 0] }, () => {
      for (const [turn, size] of [[-30, 1.1], [40, 1], [100, 1.1], [200, 0.9]] as const) k.at({ rot: [0, 0, turn], scale: size }, () => k.plate(spray, 0.03, leaf))
      k.ball([0, 0.02, 0.06], [0.09, 0.09, 0.05], petal)
    })
    k.tube([[0, 1.26, -0.96], [0, 1.38, -1.24], [wave(p, 0.08), 1.68, -1.38], [wave(p, 0.16), 2.02, -1.26]], 0.13, 0.04, wood)
    k.cone([wave(p, 0.04), 1.54, -1.32], [0.24 + wave(p, 0.06), 1.82, -1.52], 0.06, bark)
    k.plate(spray, 0.03, leaf, { pos: [0.24 + wave(p, 0.06), 1.8, -1.52], rot: [0, 0, 20] })
  },
}

export const GLOOM: Creature[] = [mopewing, dolemoth, requimoth, lurelet, anglurk, hollowulf]
