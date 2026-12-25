import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, tint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { along, around, beats, bowed, ownBow, spin, stride, toward } from './venom.ts'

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
const crumbInk = '#5e2f18'
const burnt = paint('#6b3418')
const butter = paint('#ffe34d', { gloss: 0.5 })
const honey = paint('#ffab1f', { gloss: 0.7 })
const drip = (k: Rig, [x, y, z]: V3, length: number, out: number, material: Material) => {
  k.limb([x, y, z], [x * (1 + out), y - length, z * (1 + out)], 0.045, 0.035, material)
  k.ball([x * (1 + out), y - length, z * (1 + out)], [0.06, 0.075, 0.06], material)
}

const china = paint('#fdf6ec', { gloss: 0.4 })
const tea = paint('#b8683a')
const cup = (k: Rig, pos: V3, tilt: number, size = 1) => k.at({ pos, rot: [tilt, 0, 0], scale: size }, () => {
  k.limb([0, -0.06, 0], [0, 0.07, 0], 0.09, 0.14, china)
  k.ball([0, 0.17, 0], [0.12, 0.035, 0.12], tea)
})

const hood = paint('#5f4fa6', {}, ([x, y, z]) => (y > -0.3 && Math.hypot((((Math.atan2(x, z) + 6.6) * 1.9) % 1) - 0.5, (y - 0.42) * 1.3) < 0.17 ? hem : null))
const hem = paint('#b9a7ea')
const mopeFur = paint('#a796cc', { grain: 0.1 }, ([, y]) => (y < 0.5 && Math.abs((y * 2.6 + 9) % 1) < 0.3 ? hood : null))
const mopeFace = paint('#ecdff6')
const mopeWingOf = (edge: Material) => paint('#7f6fb8', {}, ([x, y]) => {
  const spot = Math.hypot(x - 0.52, y + 0.4)
  return spot < 0.12 ? moonDust : spot < 0.2 ? hood : Math.hypot(x - 0.3, y + 0.3) > 0.56 ? edge : null
})
const mopeWing = mopeWingOf(hem)
const toastWing = mopeWingOf(burnt)
const nutShell = paint('#a8683a', { gloss: 0.3 }, ([, y]) => (y > 0.3 ? nutCap : null))
const nutCap = paint('#6d4630', { grain: 0.15 })
const snapped = paint('#fff4e2')
const soot = paint('#33284e')

// Droopy moth child under a hood several sizes too big
const mopewing: Creature = ownBow({
  id: 'mopewing', size: 0.82, gait: 'drift', head: { at: [0.05, 1.32, 0.1], r: 0.84 },
  build(k, p) {
    const [offering, hushed] = beats(p)
    const sit = p.sleep * 0.24 + p.rest * 0.18 + p.sad * 0.1
    const fold = p.sleep + p.rest * 0.7 + p.sad * 0.4
    const droop = wave(p, 5) + p.strike * 58 + p.cast * 46 - p.wind * 16 - p.hurt * 10 + p.walk * (24 + wave(p, 30)) + p.joy * (30 + wave(p, 22)) - fold * 14 - hushed * 12
    k.at({ pos: [0, p.walk * (0.2 + wave(p, 0.04, 0.25)), 0] }, () => {
      k.both(() => {
        k.plate(smooth([[0, 0.08], [0.46, 0.12], [0.84, -0.14], [0.86, -0.56], [0.56, -0.84], [0.18, -0.6]]), 0.05, k.skin ? toastWing : mopeWing, { pos: [0.16, 0.94 - sit * 0.4, -0.26], rot: [8, 16 - fold * 58, droop - 4] })
        k.ball(toward([0.18, 0.09, 0.16], [fold, [0.2, 0.1, 0.42]], [hushed, [0.22, 0.09, 0.4]], [p.walk, [0.14, 0.02, -0.02]]), [0.13, 0.09, 0.17], hood)
        k.limb([0.3, 0.72 - sit, 0.2], toward([0.1, 0.6 + p.cast * 0.34, 0.44 + p.strike * 0.16], [offering, [0.15, 0.68, 0.66]], [p.eat, [0.12, 0.7 + p.eat * 0.08, 0.6]], [p.joy, [0.5, 0.98, 0.34]], [fold, [0.1, 0.42, 0.48]]), 0.09, 0.08, mopeFace)
      })
      k.ball([0, 0.48 - sit * 0.5, 0], [0.4, 0.44, 0.38], mopeFur)
      if (offering) brokenCup(k, [0, 0.72, 0.76])
      if (p.eat) k.ball([0, 0.76 + p.eat * 0.07, 0.68], p.eat === 1 ? [0.11, 0.09, 0.1] : 0.13, nutShell)
      if (p.sad) for (const [x, z, turn] of [[-0.1, 0.62, -24], [0.12, 0.66, 38]] as const) k.at({ pos: [x, 0.42, z], rot: [0, 0, turn] }, () => {
        k.limb([0, -0.08, 0], [0, 0.07, 0], 0.035, 0.035, snapped)
        k.ball([0, 0.1, 0], 0.045, soot)
      })
      bowed(k, 0.8, [p.sleep * 12 + p.eat * 9 + p.sad * 13 - p.joy * 10 - offering * 9, 0, p.sleep * 7 + offering * 6], sit, () => mopeHead(k, p))
    })
    if (hushed) for (const [x, y, z, size] of [[-0.62, 0.2, 0.7, 0.1], [-0.84, 0.32, 0.66, 0.07], [-0.98, 0.46, 0.6, 0.045]] as const) k.ball([x, y, z], size, hem)
  },
})
// Still a good cup
const brokenCup = (k: Rig, pos: V3) => k.at({ pos, rot: [10, 0, -8], scale: 1.25 }, () => {
  cup(k, [0, 0, 0], 0)
  for (const [y, lean] of [[0.09, 0.03], [-0.05, -0.02]] as const) k.limb([0.13, y, 0.02], [0.2, y + lean, 0.02], 0.035, 0.03, china)
  k.line([[-0.04, 0.12, 0.16], [-0.01, 0.04, 0.15], [-0.06, -0.02, 0.13]], ink)
})
function mopeHead(k: Rig, p: Pose) {
  const [offering, hushed] = beats(p)
  const line = k.skin ? crumbInk : ink
  const giggle = p.sleep * wave(p, 0.06, 0.2)
  k.wear([0, 1.17, 0.04], 0.5)
  k.ball([0, 1.14 - hushed * 0.4, 0.2 - hushed * 0.12], [0.47, 0.42, 0.4], mopeFace)
  k.at({ pos: [0, -hushed * 0.52 - p.sad * 0.07 - p.sleep * 0.05, 0] }, () => {
    k.soft(0.18, () => {
      k.ball([0, 1.32, -0.08], [0.66, 0.6, 0.6], hood)
      k.ball([0, 1.6, 0.28], [0.52, 0.28, 0.36], hood)
      k.tube([[0, 1.8, -0.2], [0.12, 2.06, -0.44], [0.4, 2.1 + giggle, -0.66], [0.66 + wave(p, 0.03), 1.84 + p.strike * 0.2 + giggle * 2 - hushed * 0.14, -0.76]], 0.34, 0.1, hood)
    })
    k.ball([0.72 + wave(p, 0.05), 1.62 + p.strike * 0.3 + p.joy * 0.2 + giggle * 2.4 - hushed * 0.18, -0.78], [0.13, 0.18, 0.13], moon)
    if (hushed) k.ring([0, 0.98, 0.04], 0.6, 0.12, hem)
    else k.ring([0, 1.17, 0.27], 0.49, 0.12, hem, [110, 0, 0])
    k.both(() => {
      k.plate(comb(0.72, 0.95, 0.13, 6), 0.03, feeler, { pos: [0.3, 1.72, 0.36], rot: [0, 24, wave(p, 6, 0.15) - 6 - p.hurt * 16 - p.sad * 34 - p.sleep * 26 - hushed * 40 + p.joy * 16], round: 0.012 })
      if (hushed) return
      k.eye([0.21, 1.12, 0.59], [0.32, 0.02, 1], [0.14, 0.2], { style: offering || p.joy ? 'calm' : 'sleepy', iris: k.skin ? '#b5521f' : '#8a5bd0', look: [0, offering ? 0.6 : -0.3 - p.sad * 0.4], tilt: offering ? -12 : -20 })
      k.line([[0.1, 1.36, 0.58], [0.26, 1.31, 0.56]], line)
    })
    if (k.skin) meltedPat(k)
  })
  // Very nearly a smile
  const glad = (offering + p.joy) * 0.075
  if (!hushed) k.line([[-0.07, 0.9 + glad * 0.5, 0.56], [0, 0.94 - glad, 0.58], [0.07, 0.9 + glad * 0.5, 0.56]], line)
}
const meltedPat = (k: Rig) => {
  k.ball([0, 1.86, 0.3], [0.32, 0.07, 0.24], butter, [24, 0, 0])
  k.box([0.02, 1.95, 0.24], [0.17, 0.08, 0.14], 0.03, butter, [20, 24, 0])
  for (const [x, y, z, length] of [[-0.24, 1.82, 0.42, 0.13], [0.06, 1.8, 0.54, 0.16], [0.3, 1.8, 0.36, 0.2]] as const) drip(k, [x, y, z], length, 0.12, butter)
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
const cloakOf = (edge: Material) => paint('#54469a', {}, ([x, y, z]) => {
  const spot = Math.hypot((x - 0.44) * 1.1, (y + 0.92) * 0.9)
  if (Math.hypot(x * 0.55, y) > 1.24) return edge
  if (z > 0) return Math.abs((Math.atan2(x, -y) * 7 + 9) % 1) < 0.2 ? hem : lining
  if (spot < 0.1) return moonDust
  if (spot < 0.19) return night
  if (spot < 0.25) return hem
  return Math.abs((Math.atan2(x, -y) * 7 + 9) % 1) < 0.14 ? night : null
})
const lining = paint('#8778c4')
const lapelOf = (edge: Material) => paint('#54469a', {}, ([x, y]) => (y < -1.08 || x < 0.1 - y * 0.12 ? edge : Math.abs((x * 5 + y * 0.6 + 9) % 1) < 0.16 ? night : null))
const mourning = { cloak: cloakOf(hem), lapel: lapelOf(hem) }
const toasted = { cloak: cloakOf(burnt), lapel: lapelOf(burnt) }
const turnedVeil = paint('#a99ad8', {}, ([x, y]) => (y > 0.3 ? veil : (Math.round(x * 12) + Math.round(y * 12)) % 2 === 0 ? veil : null))
const chairWood = paint('#8d5a3c', { grain: 0.14 })

// Somebody small who was afraid a moment ago
const littleLight = (k: Rig, pos: V3, size: number) => k.at({ pos, rot: [0, 36, 0], scale: size }, () => {
  k.ball([0, 0.16, 0], [0.16, 0.17, 0.16], moon)
  k.cone([0, 0.26, 0], [0.03, 0.52, 0], 0.1, moon)
  for (const x of [-0.07, 0.07]) k.ball([x, 0.17, 0.14], [0.03, 0.045, 0.03], night)
})
const emptyChair = (k: Rig) => {
  k.both(() => {
    k.limb([0.46, 0.04, -0.62], [0.46, 1.96, -0.7], 0.055, 0.055, chairWood)
    k.ball([0.46, 2.04, -0.7], 0.085, chairWood)
    k.limb([0.44, 0.04, 0.3], [0.44, 0.5, 0.28], 0.05, 0.05, chairWood)
  })
  for (const [y, tall] of [[1.76, 0.11], [1.42, 0.07]] as const) k.box([0, y, -0.69], [0.46, tall, 0.04], 0.03, chairWood)
}

// Moth widow, wings folded round her like a mourning cloak
const dolemoth: Creature = ownBow({
  id: 'dolemoth', size: 0.93, gait: 'drift', head: { at: [0, 2.05, 0.1], r: 0.66 },
  build(k, p) {
    const [unveiling, sheltering] = beats(p)
    const seated = p.sleep + p.rest
    const { cloak, lapel } = k.skin ? toasted : mourning
    const flutter = p.cast * 82 + p.strike * 62 - p.wind * 8 + p.hurt * 12 + wave(p, 2) + p.joy * (30 + wave(p, 14)) + p.walk * (12 + wave(p, 9)) - p.sad * 6
    k.tube(along([[0, 1.4, 0], [0, 0.95, 0.03], [0, 0.55, 0], [0, 0.16, -0.12 + wave(p, 0.04)]],
      [seated, [[0, 1.4, 0], [0, 0.92, 0.06], [0, 0.6, 0.34], [0, 0.2, 0.46]]], [p.walk, [[0, 1.4, 0], [0, 0.95, 0], [0, 0.58, -0.14], [wave(p, 0.08), 0.24, -0.42]]]), 0.32, 0.1, gown)
    k.both((side) => {
      const open = flutter + (side === 1 ? sheltering * 84 : -sheltering * 4)
      k.plate(smooth([[-0.04, 0.06], [0.36, 0.04], [0.62, -0.5], [0.96, -1.3], [0.66, -1.24], [0.44, -1.48], [0.22, -1.3], [0.0, -1.4]]), 0.05, cloak, { pos: [0.03 - (side === 1 ? sheltering * 0.12 : 0), 1.46, -0.3], rot: [6 - p.strike * 12 + p.walk * 10, -26 + open * 0.5, open * 0.75 + 2] })
      k.plate(smooth([[0, 0.02], [0.24, -0.08], [0.56, -0.66], [0.8, -1.26], [0.46, -1.16], [0.24, -1.32], [0.1, -0.7]]), 0.05, lapel, { pos: [0.24, 1.46, 0.2], rot: [-10 + p.eat * 12 + p.walk * 14, -40 + open * 0.6, open * 0.55 - 6] })
      const holding = Math.max(p.eat, p.rest)
      const hand = toward([0.1, 1.08 + p.cast * 0.34, 0.36 + p.strike * 0.2], [holding, [0.13, 1.22 + p.eat * 0.12, 0.54]], [side === 1 ? unveiling : 0, [0.36, 2.14, 0.5]])
      if (side === 1 && unveiling) k.tube([[0.3, 1.4, 0.2], [0.52, 1.72, 0.44], hand], 0.08, 0.07, ruff)
      k.ball(hand, [0.09, 0.1, 0.09], ruff)
    })
    if (p.eat || p.rest) cup(k, [0, 1.26 + p.eat * 0.13, 0.6], p.eat * -14, 1.1)
    if (seated) emptyChair(k)
    if (sheltering) for (const [x, y, z, size] of [[0.58, 0.3, 0.4, 1.25], [1.0, 0.24, 0.26, 1], [0.86, 0.66, 0.1, 0.9]] as const) littleLight(k, [x, y + wave(p, 0.03, x), z], size)
    k.ball([0, 1.48, 0.04], [0.44, 0.19, 0.38], ruff)
    bowed(k, 1.5, [p.sleep * 18 + p.eat * 10 + p.sad * 18 - p.joy * 8 - unveiling * 6, 0, p.sleep * 14 + sheltering * -9 + p.rest * 4], 0, () => widowHead(k, p))
    if (k.skin) for (const [x, y, z, length] of [[-0.34, 1.44, 0.3, 0.16], [0.02, 1.4, 0.42, 0.22], [0.36, 1.44, 0.28, 0.14]] as const) drip(k, [x, y, z], length, 0.06, honey)
  },
})
const dimMoon = paint('#ffe7a3', { contrast: 0.8 })
function widowHead(k: Rig, p: Pose) {
  const [unveiling, sheltering] = beats(p)
  k.wear([0, 1.92, 0.08], 0.43)
  k.plate(smooth([[-0.2, 0], [-0.46, 0.42], [-0.26, 0.6], [0, 0.7], [0.26, 0.6], [0.46, 0.42], [0.2, 0]]), 0.05, crest, { pos: [0, 2.06, -0.12], rot: [-12 - p.sad * 26 - p.sleep * 16, 0, 0] })
  k.ball([0, 1.88, 0.18], [0.35, 0.36, 0.32], unveiling ? mopeFace : widowFace)
  k.soft(0.14, () => {
    k.ball([0, 2.02, 0.02], [0.41, 0.35, 0.34], veil)
    k.limb([0, 2.0, -0.12], [0, 1.6, -0.24], 0.33, 0.3, veil)
  })
  k.plate(smooth([[-0.26, 0.1], [0.26, 0.1], [0.44, -0.62], [0.3, -0.8], [0.15, -0.7], [0, -0.86], [-0.15, -0.7], [-0.3, -0.8], [-0.44, -0.62]], 3), 0.05, train, { pos: [0, 1.82, -0.42], rot: [10 + p.strike * 14 + wave(p, 3) + p.walk * 16, 0, 0], round: 0.03 })
  k.both(() => {
    k.plate(comb(0.74, 0.92, 0.12), 0.03, feeler, { pos: [0.14, 2.24, 0.28], rot: [0, 28, wave(p, 5, 0.1) - 4 - p.hurt * 16 + p.cast * 22 - p.sad * 34 - p.sleep * 22 + p.joy * 14], round: 0.012 })
    k.eye([0.16, 1.86, 0.485], [0.3, -0.05, 1], [0.11, 0.16], { style: unveiling || sheltering || p.joy ? 'calm' : 'sleepy', iris: k.skin ? '#b5521f' : '#8a5bd0', look: [0, unveiling ? 0.2 : -0.4], tilt: -16 })
  })
  k.ball([0, 2.24, 0.33], [0.07, 0.11, 0.05], p.sad || p.sleep ? dimMoon : moon)
  const smile = (unveiling + p.joy + sheltering) * 0.06
  k.line([[-0.05, 1.64 + smile * 0.5, 0.46], [0, 1.67 - smile, 0.47], [0.05, 1.64 + smile * 0.5, 0.46]], k.skin ? crumbInk : ink)
  if (unveiling) k.plate(smooth([[-0.3, 0], [0.3, 0], [0.46, 0.34], [0.2, 0.44], [0, 0.38], [-0.2, 0.44], [-0.46, 0.34]]), 0.05, turnedVeil, { pos: [0, 2.12, 0.34], rot: [24, 0, -6] })
  if (!k.skin) return
  k.ball([0, 2.34, 0.06], [0.3, 0.07, 0.24], honey, [10, 0, 0])
  for (const [x, z, length] of [[-0.24, 0.22, 0.2], [0.12, 0.3, 0.12], [0.3, 0.12, 0.28], [-0.3, -0.06, 0.16]] as const) drip(k, [x, 2.32, z], length, 0.2, honey)
}

const lead = '#352a63'
const PANE_COLORS = ['#8f62e6', '#5f6fdc', '#4fb0bd', '#ec86b0', '#ffd070']
type Pane = readonly [x: number, y: number, color: number]
// Leaded panes round one rose window
const glass = (colors: Material[], center: V2, size: number, seeds: Pane[]) => paint(lead, {}, ([x, y]) => {
  const [dx, dy] = [x - center[0], y - center[1]]
  const r = Math.hypot(dx, dy) / size
  const petal = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1
  if (r < 0.34) return colors[AMBER]!
  if (r < 0.48 || (r < 1 && Math.abs(petal - 0.5) > 0.5 - 0.1 / r)) return null
  if (r < 1) return colors[ROSE]!
  if (r < 1.16) return null
  const near = seeds.map((seed) => ({ d: Math.hypot(x - seed[0], y - seed[1]), color: seed[2] })).sort((a, b) => a.d - b.d)
  return near[1]!.d - near[0]!.d < 0.07 ? null : colors[near[0]!.color]!
})
const [VIOLET, INDIGO, TEAL, ROSE, AMBER] = [0, 1, 2, 3, 4] as const
const stained = (colors: Material[]) => ({
  colors,
  upper: glass(colors, [0.98, 0.56], 0.3, [[0.24, 0.16, VIOLET], [0.56, 0.5, TEAL], [0.6, 0.02, INDIGO], [0.92, 1.0, VIOLET], [1.34, 1.1, INDIGO], [1.5, 0.66, TEAL], [1.2, 0.08, VIOLET]]),
  lower: glass(colors, [0.62, -0.44], 0.2, [[0.16, -0.16, INDIGO], [0.5, -0.1, VIOLET], [0.96, -0.24, TEAL], [0.34, -0.72, TEAL], [0.84, -0.84, INDIGO], [0.64, -1.14, VIOLET]]),
})
const dusky = stained(PANE_COLORS.map((color) => paint(color, { gloss: 0.12, contrast: 0.75 })))
const blazing = stained(PANE_COLORS.map((color) => paint(color, { glow: true })))
const ivory = paint('#f3ebe2', { grain: 0.06 })
const mask = paint('#fbf5ee', {}, ([x, y, z]) => (z > 0 && Math.abs(x) < 0.12 && y > 0.3 ? mauve : null))
const mauve = paint('#a58fd6')
const robe = paint('#f3ebe2', {}, ([x, , z]) => (Math.abs(((Math.atan2(x, z) * 1.6 + 11) % 1) - 0.5) < 0.2 ? mauve : null))
const pipe = paint('#e2b457', { gloss: 0.4 }, ([, y, z]) => (y > 1 ? hollow : z < 0 && y > 0.5 && y < 0.66 ? hollow : null))
const soundingPipe = paint('#e2b457', { gloss: 0.4 }, ([, y, z]) => (y > 1 ? moon : z < 0 && y > 0.5 && y < 0.66 ? hollow : null))
const hollow = paint(lead)
const PIPES = [0.34, 0.5, 0.66, 0.84, 0.66, 0.5, 0.34]
const CRUMB: V2[] = [[-0.2, 0], [0.2, 0], [0.21, 0.26], [0.27, 0.34], [0.24, 0.46], [0.1, 0.51], [-0.1, 0.51], [-0.24, 0.46], [-0.27, 0.34], [-0.21, 0.26]]
const toast = paint('#f6c462', { grain: 0.12 }, ([x, y]) => (Math.abs(x) > 0.18 || y > 0.43 || y < 0.05 ? burnt : null))
const PANE_SHAPE: V2[] = [[0, -0.24], [0.15, 0], [0, 0.24], [-0.15, 0]]

// Pale cathedral moth: organ pipes for a crown, stained glass for wings
const requimoth: Creature = ownBow({
  id: 'requimoth', size: 1, gait: 'drift', head: { at: [0, 2.0, 0.15], r: 0.85 },
  build(k, p) {
    const [closing, playing] = beats(p)
    const beat = wave(p, 6) + p.wind * 20 - p.strike * 34 - p.cast * 10 + p.hurt * 22 + p.walk * wave(p, 16) + p.joy * wave(p, 18)
    const fold = closing * 46 + p.sleep * 56 + p.rest * 26 + p.eat * 10
    const hang = wave(p, 0.05, 0.2) + p.walk * wave(p, 0.06)
    const window = playing || p.joy ? blazing : dusky
    k.both(() => {
      k.at({ pos: [0.16, 1.45, -0.14], rot: [-6, 14 + beat + fold, beat * 0.3 + playing * 8 + p.joy * 8 - p.sad * 10 - p.sleep * 8] }, () => {
        k.plate(smooth([[0, -0.06], [0.1, 0.24], [0.7, 0.92], [1.36, 1.26], [1.62, 0.96], [1.42, 0.32], [1.04, -0.02], [0.5, -0.12]]), 0.05, window.upper)
        k.plate(smooth([[0, 0.06], [0.6, -0.02], [1.0, -0.3], [0.94, -0.78], [0.66, -1.34], [0.5, -0.92], [0.16, -0.5]]), 0.05, window.lower, { pos: [0, 0, -0.07] })
      })
      k.limb([0.38, 1.24, 0.14], toward([0.08, 1.04 + p.cast * 0.5, 0.48 + p.strike * 0.2], [p.eat, [0.16, 1.3 + p.eat * 0.06, 0.56]], [playing, [0.62, 1.56, 0.42]], [p.joy, [0.6, 1.6, 0.4]], [p.sad, [0.12, 0.9, 0.4]]), 0.075, 0.075, ivory)
    })
    k.tube(along([[0, 1.24, 0], [0, 0.84, 0.06], [hang, 0.44, 0], [hang * 2, 0.06, -0.24]], [p.walk, [[0, 1.24, 0], [0, 0.86, -0.04], [hang, 0.5, -0.2], [hang * 2, 0.22, -0.52]]], [p.sleep, [[0, 1.24, 0], [0, 0.86, 0.1], [0.1, 0.5, 0.06], [0.3, 0.2, 0.2]]]), 0.36, 0.05, robe)
    k.soft(0.1, () => {
      k.ball([0, 1.44, 0.02], [0.46, 0.22, 0.4], ivory)
      k.both(() => k.ball([0.18, 1.32, 0.26], [0.17, 0.17, 0.14], ivory))
      k.ball([0, 1.22, 0.32], [0.13, 0.17, 0.11], ivory)
    })
    bowed(k, 1.5, [p.sleep * 15 + p.eat * 9 + p.sad * 16 - p.joy * 4 + closing * 8 - playing * 8, 0, p.sleep * 6], 0, () => organHead(k, p))
    if (p.eat) soup(k, [0, 1.3 + p.eat * 0.08, 0.64])
    if (playing) floorWindow(k, p)
  },
})
const soup = (k: Rig, pos: V3) => k.at({ pos }, () => {
  k.limb([0, -0.06, 0], [0, 0.04, 0], 0.13, 0.2, china)
  k.ball([0, 0.2, 0], [0.17, 0.035, 0.17], butter)
})
// What the windows leave on the ground
const floorWindow = (k: Rig, p: Pose) => around(9, (h, i) => {
  const far = i % 2 ? 1.12 : 0.7
  const [x, , z] = spin(h, [far, 0, far * 0.44], [0, 0, -0.08])
  k.at({ pos: [x, 0.05, z], rot: [0, h, 0], scale: 1.1 + wave(p, 0.1, i * 0.2) }, () => k.plate(PANE_SHAPE, 0.02, blazing.colors[i % 5]!, { rot: [-90, 0, 0] }))
}, 10)
function organHead(k: Rig, p: Pose) {
  const [closing, playing] = beats(p)
  const open = playing || p.joy
  k.wear([0, 1.9, 0.1], 0.42)
  for (const [i, height] of PIPES.entries()) {
    const x = (i - 3) * 0.155
    const top: V3 = [x * 1.4, 2.0 + height + p.cast * 0.1 * (i % 2) + p.joy * wave(p, 0.08, i * 0.3) - p.sad * height * 0.2, -0.24]
    k.limb([x, 1.8, -0.18], top, 0.06, 0.075, open ? soundingPipe : pipe)
    k.ring(top, 0.075, 0.028, pipe, [0, 0, -x * 26])
    if (playing && i % 2) k.ball([x * 1.9, top[1] + 0.12 + wave(p, 0.05, i * 0.3), -0.2], 0.05, blazing.colors[i % 5]!)
  }
  k.ball([0, 1.88, 0.16], [0.38, 0.36, 0.33], mask)
  k.both(() => {
    k.plate(comb(0.7, 0.55, 0.1), 0.03, ivory, { pos: [0.2, 2.1, 0.32], rot: [0, 8, wave(p, 5, 0.1) - 14 - p.hurt * 20 - p.sad * 32 - p.sleep * 20 + p.joy * 14], round: 0.012 })
    k.eye([0.17, 1.86, 0.475], [0.35, -0.02, 1], [0.12, 0.17], { style: closing || p.sad ? 'sleepy' : 'calm', iris: k.skin ? '#d0701e' : '#8f62e6', dark: k.skin ? '#4a2412' : '#2c1f52', tilt: -14, look: [0, p.sad * -0.6] })
  })
  if (playing) k.ball([0, 1.63, 0.44], [0.055, 0.07, 0.04], hollow)
  else k.line([[-0.06, 1.65 + p.joy * 0.03, 0.45], [0, 1.63 - p.joy * 0.03, 0.46], [0.06, 1.65 + p.joy * 0.03, 0.45]], k.skin ? crumbInk : ink)
  if (k.skin) for (const [x, y, lean] of [[-0.33, 2.08, 16], [0, 2.3, 0], [0.33, 2.08, -16]] as const) k.plate(CRUMB, 0.09, toast, { pos: [x, y, -0.06], rot: [-8, 0, lean], round: 0.03 })
}

const plum = paint('#7d4a84', { gloss: 0.2 }, ([x, y, z]) => (y < -0.1 && z > -0.3 ? belly : Math.hypot(((x + z) * 3 + 9) % 1 - 0.5, (y * 3.4 + 9) % 1 - 0.5) < 0.2 && y > 0.3 ? bruise : null))
const bruise = paint('#5c3368')
const belly = paint('#eab7a4')
const web = paint('#c0628e', {}, ([x, y]) => (Math.abs((Math.atan2(y, x) * 4 + 9) % 1) < 0.2 ? bruise : null))
const maw = paint('#3a1738')
const tooth = paint('#fff4da')
const brass = paint('#d7a144', { gloss: 0.4 })
const lamp = paint('#d9ff8a', { glow: true })
const lampLow = paint('#8fa662')

const feastRib = paint('#ffd24a', { glow: true })
const ribbed = ([, y]: V3) => (Math.abs(((y * 2.4 + 9) % 1) - 0.5) < 0.13 ? feastRib : null)
const feastPaper = paint('#ff5a36', { glow: true }, ribbed)
const feastLow = paint('#a83a2c', { contrast: 0.8 })
const feastRed = paint('#d8322c')
// Round paper, for a feast
const paperLantern = (k: Rig, size: number, lit: boolean) => k.at({ scale: size }, () => {
  k.limb([0, -0.06, 0], [0, -0.12, 0], 0.13, 0.15, brass)
  k.ball([0, -0.42, 0], [0.34, 0.29, 0.34], lit ? feastPaper : feastLow)
  k.limb([0, -0.7, 0], [0, -0.74, 0], 0.15, 0.13, brass)
  k.cone([0, -1.12, 0], [0, -0.74, 0], 0.09, feastRed)
})

const mat = paint('#e8607e', {}, ([x, y]) => (Math.abs(x) > 0.26 || (y > 0.56 && y < 0.64) || y > 0.73 ? matEdge : null))
const matEdge = paint('#ffd9c0')
const root = paint('#f2a76a', { grain: 0.1 }, ([, y]) => (Math.abs(((y * 4 + 9) % 1) - 0.5) < 0.1 ? rootRing : null))
const rootRing = paint('#c97a48')
const rootLeaf = paint('#8fb069')
const dreadfulRoot = (k: Rig, bitten: number) => {
  k.limb([0.34 - bitten * 0.1, 0.04, 0], [-0.3 + bitten * 0.34, -0.03, 0.05], 0.13, 0.06, root)
  for (const turn of [-60, -90, -120]) k.at({ pos: [0.42 - bitten * 0.1, 0.05, 0], rot: [0, 0, turn] }, () => k.plate([[-0.04, 0], [0.04, 0], [0.07, 0.16], [0, 0.26], [-0.07, 0.16]], 0.04, rootLeaf))
}
const nightCandle = (k: Rig, pos: V3) => k.at({ pos }, () => {
  k.ball([0, 0.03, 0], [0.26, 0.05, 0.26], china)
  k.limb([0, 0.08, 0], [0, 0.26, 0], 0.085, 0.08, snapped)
  k.cone([0, 0.38, 0], [0, 0.64, 0], 0.075, moon)
})

// Floating anglerfish fry, all underbite and one small lamp
const lurelet: Creature = ownBow({
  id: 'lurelet', size: 0.82, gait: 'drift', head: { at: [0, 1.15, 0.3], r: 0.85 },
  build(k, p) {
    const [testing, hosting] = beats(p)
    const chewing = p.eat === 1 ? 1 : 0
    const lift = 0.3 + wave(p, 0.05) - p.sleep * 0.22 - p.sad * 0.14 - p.rest * 0.08 + p.walk * wave(p, 0.05, 0.3)
    const gape = p.wind * 0.12 - p.strike * 0.05 + p.cast * 0.06 + hosting * 0.26 + testing * 0.05 + p.joy * 0.12 + (p.eat && !chewing ? 0.13 : 0) - p.sleep * 0.04
    const nod = wave(p, 0.05, 0.2) + p.strike * 0.2 + p.joy * wave(p, 0.14)
    const wag = 1 + p.walk * 1.4 + p.joy
    k.at({ pos: [0, lift, hosting * -0.36 - p.sleep * 0.3], rot: [p.sad * 8 + p.walk * 5 - hosting * 9 + chewing * 6, 0, p.walk * wave(p, 4, 0.1)] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.82, -0.05], [0.56, 0.5, 0.6], plum)
        k.limb([0, 0.74, -0.5], [wave(p, 0.08) * wag, 0.8, -0.86], 0.3, 0.1, plum)
      })
      k.wear([0, 0.9, 0.0], [0.56, 0.44, 0.58])
      k.ball([0, 0.68 - gape, 0.34], [0.5, 0.18 + hosting * 0.12, 0.4], maw)
      k.soft(0.1, () => {
        k.ball([0, 0.46 - gape, 0.26], [0.6, 0.26, 0.56], belly)
        k.ball([0, 0.52 - gape, 0.62], [0.42, 0.18, 0.26], belly)
      })
      k.both((side) => {
        k.cone([0.36, 0.56 - gape, 0.66], [0.42, 0.96 - gape, 0.7], 0.1, tooth)
        k.cone([0.15, 0.6 - gape, 0.82], [0.15, 0.78 - gape, 0.84], 0.07, tooth)
        k.plate(smooth([[0, 0.06], [0.3, 0.22], [0.52, 0.04], [0.42, -0.1], [0.46, -0.28], [0.2, -0.16]]), 0.04, web, { pos: [0.52, 0.66, -0.05], rot: [0, 28, wave(p, 16) * wag - 10 - p.strike * 30 + p.cast * 30 + hosting * 34 + p.joy * 22 - (p.sad + p.sleep) * 26] })
        k.eye([0.27, 1.0, 0.45], [0.4, 0.22, 1], [0.15, 0.17], { style: p.sad || p.rest ? 'calm' : testing ? 'round' : 'bold', iris: '#e0a63a', tilt: 6, look: [0, testing * 0.8 - p.sad * 0.5] })
        k.limb([0.16, 1.2 + testing * 0.05, 0.44], [0.36, 1.24 + testing * 0.05 + (chewing && side === 1 ? 0.07 : 0) - p.sad * 0.08, 0.33], 0.055, 0.045, bruise)
        if (hosting) k.cone([0.24, 0.76, 0.52], [0.26, 0.6, 0.56], 0.06, tooth)
        if (chewing) k.ball([0.42, 0.58, 0.5], 0.17, belly)
      })
      k.plate([[0, 0], [-0.14, 0.34], [-0.26, 0.14], [-0.42, 0.42], [-0.5, 0.1], [-0.66, 0.24], [-0.62, -0.06]], 0.04, web, { pos: [0, 1.2, 0.02], rot: [0, -90, 0] })
      k.plate([[0, 0], [0.34, 0.36], [0.26, 0.08], [0.44, -0.06], [0.24, -0.12], [0.26, -0.38]], 0.04, web, { pos: [wave(p, 0.08) * wag, 0.8, -0.86], rot: [0, 90 + wave(p, 20) * wag, 0] })
      if (hosting) welcomeMat(k, 0.66 - gape)
      if (p.eat) k.at({ pos: [0, 0.7 - gape * 0.4, 0.84] }, () => dreadfulRoot(k, chewing))
      lure(k, p, nod)
    })
    if (p.sleep) nightCandle(k, [-0.42, 0.18, 0.72])
  },
})
const welcomeMat = (k: Rig, high: number) => {
  k.plate([[-0.29, 0], [0.29, 0], [0.31, 0.62], [-0.31, 0.62]], 0.07, mat, { pos: [0, high, 0.36], rot: [84, 0, 0], round: 0.03 })
  k.plate([[-0.31, 0], [0.31, 0], [0.35, 0.62], [0.33, 0.78], [-0.33, 0.78], [-0.35, 0.62]], 0.07, mat, { pos: [0, high + 0.06, 0.95], rot: [146, 0, 0], round: 0.03 })
}
const HANGING: V3[] = [[0, 1.26, 0.1], [0, 1.5, 0.1], [0.06, 1.64, 0.3], [0.12, 1.62, 0.6], [0.16, 1.48, 0.82], [0.18, 1.26, 0.96]]
function lure(k: Rig, p: Pose, nod: number) {
  const [testing, hosting] = beats(p)
  const hung = Math.max(p.sad, p.sleep, testing * 0.35, p.rest * 0.4)
  const stem = along([[0, 1.26, 0.1], [0, 1.58, 0.06], [0, 1.82, 0.2], [nod * 0.4, 1.96, 0.46], [nod * 0.8, 1.95, 0.74], [nod, 1.8, 0.95]], [hung, HANGING])
  const lit = !p.sad && !p.sleep && !testing
  k.tube(stem, 0.065, 0.035, bruise)
  k.at({ pos: toward([nod, 1.78, 0.96], [hung, [0.18, 1.24, 0.97]]), rot: [0, 0, nod * 90] }, () => {
    if (k.skin) return paperLantern(k, 0.66 + p.cast * 0.12 + hosting * 0.24, lit)
    k.cone([0, -0.04, 0], [0, 0.1, 0], 0.15, brass)
    k.ball([0, -0.2, 0], 0.13 + p.cast * 0.06 + hosting * 0.1 + p.joy * 0.05 - (lit ? 0 : 0.02), lit ? lamp : lampLow)
    k.ball([0, -0.35, 0], [0.09, 0.04, 0.09], brass)
    k.both(() => k.limb([0.14, -0.05, 0.06], [0.1, -0.34, 0.05], 0.022, 0.022, brass))
  })
}

const hide = paint('#643a70', { gloss: 0.2, grain: 0.06 }, ([x, y, z]) => (Math.hypot(((x * 2 + z) * 2 + 9) % 1 - 0.5, (y * 3 + z + 9) % 1 - 0.5) < 0.22 && y > -0.2 ? bruise : null))
const gullet = paint('#d9447a', { glow: true })
const jawSkin = paint('#e3a798', { grain: 0.06 }, ([, y, z]) => (y < -0.3 && z < 0.5 ? hide : null))
interface Caller { stem: V3; tip: V3; coat: string }
const crowd: Caller[] = [
  { stem: [0, 1.5, 0.2], tip: [0, 2.12, 0.7], coat: '#f2c15e' }, { stem: [0.3, 1.48, 0], tip: [0.52, 2.22, 0.3], coat: '#6fb7c8' },
  { stem: [-0.3, 1.48, 0], tip: [-0.56, 2.14, 0.34], coat: '#e07a8e' }, { stem: [0.16, 1.5, -0.3], tip: [0.24, 2.52, -0.1], coat: '#e07a8e' },
  { stem: [-0.16, 1.5, -0.3], tip: [-0.24, 2.46, -0.06], coat: '#a58fd6' }, { stem: [0.5, 1.36, -0.3], tip: [0.94, 2.0, -0.2], coat: '#f2c15e' },
  { stem: [-0.5, 1.36, -0.3], tip: [-0.92, 1.96, -0.16], coat: '#6fb7c8' },
]
const doll = paint('#fff2b8', { glow: true })
const dollLow = paint('#c9a88a')
// Where they lean in to hear the end of it
const HUDDLE: V3[] = [[0.02, 1.86, 0.62], [0.27, 1.94, 0.42], [-0.26, 1.9, 0.44], [0.16, 2.12, 0.18], [-0.14, 2.14, 0.2], [0.42, 1.84, 0.16], [-0.42, 1.82, 0.18]]
// The yellow one and the pink one step aside
const MAKES_ROOM: Record<number, number> = { 0: 0.22, 2: -0.12 }
// There was always a gap here
const NEWCOMER: V3 = [-0.24, 2.6, 0.5]

// Walking jaw under a false crowd of little lantern people
const anglurk: Creature = ownBow({
  id: 'anglurk', size: 0.94, head: { at: [0, 1.15, 0.45], r: 1.1 },
  build(k, p) {
    const [huddled, partying] = beats(p)
    const chewing = p.eat === 1 ? 1 : 0
    const gape = wave(p, 2) + p.wind * 14 - p.strike * 14 + p.cast * 8 - p.hurt * 10 - huddled * 12 + partying * 26 + p.joy * (8 + wave(p, 8)) - p.sleep * 9 - p.sad * 8 - p.rest * 5 + (p.eat && !chewing ? 12 : 0) - chewing * 8
    const wag = 1 + p.walk + p.joy
    k.soft(0.2, () => {
      k.ball([0, 0.62, -0.35], [0.74, 0.5, 0.6], hide)
      k.tube([[0, 0.66, -0.7], [wave(p, 0.06) * wag, 0.62, -1.1], [wave(p, 0.14) * wag, 0.78 - p.sad * 0.3 - p.sleep * 0.4, -1.4]], 0.42, 0.12, hide)
    })
    k.plate([[0, 0], [0.42, 0.5], [0.34, 0.16], [0.6, 0.06], [0.34, -0.1], [0.4, -0.42]], 0.05, web, { pos: [wave(p, 0.14) * wag, 0.78 - p.sad * 0.3 - p.sleep * 0.4, -1.36], rot: [0, 90 + wave(p, 18) * wag, 0] })
    k.ball([0, 0.72, 0.2], [0.76, 0.4, 0.62], maw)
    k.ball([0, 0.78, 0.36], [0.3 + partying * 0.12, 0.2 + p.cast * 0.1 + partying * 0.06, 0.3 + partying * 0.1], gullet)
    k.soft(0.14, () => {
      k.ball([0, 0.36, 0.26], [0.94, 0.32, 0.8], jawSkin)
      k.ball([0, 0.46, 0.72], [0.74, 0.24, 0.44], jawSkin)
    })
    k.both((side) => {
      for (const [x, z, h] of [[0.12, 1.08, 0.3], [0.36, 1.0, 0.46], [0.6, 0.82, 0.32], [0.76, 0.52, 0.4], [0.84, 0.2, 0.26]] as const) k.cone([x, 0.56, z], [x * 1.05, 0.6 + h, z + 0.02], 0.1, tooth)
      k.plate(smooth([[0, 0.1], [0.36, 0.2], [0.62, -0.02], [0.66, -0.34], [0.46, -0.24], [0.34, -0.36], [0.2, -0.2]]), 0.06, web, { pos: [0.8, 0.4, -0.05], rot: [0, 10, wave(p, 5) - p.strike * 16 + p.wind * 10 + partying * 26 + p.joy * (14 + side * wave(p, 14))] })
    })
    if (p.eat) k.at({ pos: [0.06, 0.84, 1.08], rot: [0, 0, 10], scale: 1.4 }, () => dreadfulRoot(k, chewing))
    k.at({ pos: [0, 0.9, -0.5], rot: [-gape, 0, 0] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.36, 0.36], [0.82, 0.4, 0.72], hide)
        k.both(() => k.ball([0.4, 0.62, 0.7], [0.24, 0.2, 0.22], hide))
      })
      k.wear([0.24, 0.5, 0.48], [0.5, 0.36, 0.5])
      k.both(() => {
        for (const [x, z, h] of [[0.1, 1.02, 0.2], [0.3, 0.96, 0.3], [0.52, 0.8, 0.2], [0.68, 0.56, 0.26]] as const) k.cone([x, 0.18, z], [x, 0.18 - h, z + 0.04], 0.08, tooth)
        k.eye([0.42, 0.66, 0.9], [0.35, 0.2, 1], [0.13, 0.12], { style: huddled ? 'sly' : p.sad || p.rest ? 'sleepy' : p.joy || partying ? 'bold' : 'angry', iris: '#ff9d3c', white: '#ffe7a3', look: [0, huddled * 0.8 - p.sad * 0.6] })
      })
      for (const [i, caller] of crowd.entries()) lanternPerson(k, p, caller, i)
      if (partying) lanternPerson(k, p, { stem: [-0.12, 1.5, 0.1], tip: NEWCOMER, coat: '' }, 7)
    })
  },
})
function lanternPerson(k: Rig, p: Pose, { stem, tip, coat }: Caller, i: number) {
  const [huddled, partying] = beats(p)
  const low = p.sleep || p.sad
  const lean = toward(tip, [huddled, HUDDLE[i] ?? tip], [coat ? partying : 0, [tip[0] * 1.25 + (MAKES_ROOM[i] ?? 0), tip[1] - 0.1, tip[2]]],
    [low, [tip[0] * 1.15, tip[1] - 0.42, tip[2] + 0.2]], [p.eat, [tip[0] * 0.9, tip[1] - 0.1, tip[2] + 0.16]])
  const bob = p.walk * wave(p, 0.09, i * 0.5) + p.joy * ((k.skin ? -0.08 : 0.06) + wave(p, 0.14, i * 0.36))
  const [x, y, z]: V3 = [lean[0] + wave(p, 0.05, i * 0.17), lean[1] - 0.9 + wave(p, 0.04, i * 0.23) + p.cast * 0.08 + bob, lean[2] + 0.5]
  const tilt = low * (i % 2 ? 24 : -24) + huddled * lean[0] * 50
  k.tube([[stem[0], stem[1] - 0.9, stem[2] + 0.5], [(stem[0] + x) / 2 + stem[0] * 0.3, (stem[1] - 0.9 + y) / 2, (stem[2] + 0.5 + z) / 2 - 0.08], [x, y - 0.12, z]], 0.045, 0.03, bruise)
  k.at({ pos: [x, y, z], rot: [0, 0, tilt] }, () => {
    if (k.skin) k.at({ pos: [0, 0.22, 0] }, () => paperLantern(k, 0.56, !low))
    else {
      k.cone([0, -0.06, 0], [0, 0.12, 0], 0.13, coat ? paint(coat) : doll)
      k.ball([0, 0.14, 0], 0.115, low ? dollLow : doll)
    }
    const [high, face] = k.skin ? [0.02, 0.185] : [0.15, 0.1]
    for (const side of [-1, 1]) k.eye([side * 0.05, high, face], [side * 0.2, 0, 1], [0.028, 0.04], { style: 'dot', white: '#3a1738', dark: '#3a1738' })
    // Come and join us
    if (!coat) for (const [side, up] of [[1, 0.26], [-1, 0.06]] as const) k.tube([[side * 0.08, 0.02, 0.02], [side * 0.2, 0.04, 0.05], [side * 0.27, up, 0.07]], 0.04, 0.04, doll)
  })
}

const wood = paint('#bba791', {}, ([x, y, z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 1.5 + y * 2.2)) < 0.17 ? bark : null))
const bleached = paint('#d8c8b2')
const bark = paint('#80697a')
const socket = paint('#2e2547')
const ghost = paint('#a8f5d4', { glow: true })
const ghostCore = paint('#eafff6', { glow: true })
const leaf = paint('#7fb069')
const petal = paint('#fbeef4')
const splinter: V2[] = [[-0.13, 0], [-0.1, 0.3], [-0.02, 0.5], [0.05, 0.34], [0.12, 0.38], [0.14, 0]]
const spray = smooth([[0, 0], [0.12, 0.12], [0.3, 0.1], [0.16, -0.02]])

const whitePaint = paint('#fffdf4', { gloss: 0.3 })
const waterline = paint('#2f78c4', { gloss: 0.3 })
const joint = paint('#f0bb3a', { gloss: 0.6 })
const hull = paint('#bba791', { gloss: 0.4 }, ([, y]) => (y < -0.32 ? whitePaint : y < 0.04 ? waterline : null))
const hullLeg = paint('#bba791', { gloss: 0.4 }, ([, y]) => (y > 0.55 ? whitePaint : null))
const bunting = paint('#e8483e')
const bowl = paint('#8fb8c9', { gloss: 0.4 })
const MANE = [[0, 1.9, 0.62, 0.5], [0.2, 1.74, 0.5, 0.52], [-0.2, 1.74, 0.5, 0.52], [0, 1.62, 0.36, 0.5], [0.26, 1.46, 0.4, 0.46], [-0.26, 1.46, 0.4, 0.46]] as const

// Driftwood wolf, hollow but for the pale light between its ribs
const hollowulf: Creature = ownBow({
  id: 'hollowulf', size: 0.97, gait: 'drift', head: { at: [0, 1.7, 0.9], r: 0.74 },
  build(k, p) {
    if (p.special === 0.5) return wreckage(k, p)
    const [, howling] = beats(p)
    // Everything drifts away from the heart
    const apart = (x: number, y: number, z: number, build: () => void) => k.at({ pos: [x * howling, y * howling, z * howling] }, build)
    const step = p.strike * 0.34 - p.wind * 0.16
    const lie = p.sleep + p.rest
    const glow = wave(p, 0.02) + p.cast * 0.07 - p.hurt * 0.06 + howling * 0.16 + p.joy * 0.06 - p.sad * 0.1 - lie * 0.05
    const trot = p.walk * Math.abs(wave(p, 0.05))
    const down: V3 = [0, trot - lie * 0.56 - p.sad * 0.04 - howling * 0.1, 0]
    k.at({ pos: down }, () => {
      k.ball([0, 1.0, -0.14], [0.25 + glow, 0.28 + glow, 0.5], ghost)
      apart(0, 0.24, 0, () => k.tube([[0, 1.42, 0.5], [0, 1.4, 0.1], [0, 1.36, -0.3], [0, 1.28, -0.84]], 0.14, 0.14, wood))
      apart(0, -0.16, 0, () => k.limb([0, 0.62, 0.42], [0, 0.72, -0.44], 0.08, 0.06, bark))
    })
    k.both((side) => {
      const [fore, foreUp] = stride(p, side === 1 ? 0 : 0.5)
      const [hind, hindUp] = stride(p, side === 1 ? 0.5 : 0)
      const paw = p.joy * (side === 1 ? 0.34 : 0.04)
      const [front, back]: [V3[], V3[]] = [
        along([[0.29, 0.9 + trot, 0.56], [0.31, 0.5 + foreUp * 0.12 + paw * 0.6, 0.48 + step * side * 0.5 + fore * 0.12 + paw * 0.5], [0.3, 0.12 + foreUp * 0.2 + paw, 0.58 + step * side + fore * 0.28 + paw * 0.5]],
          [lie, [[0.3, 0.38, 0.56], [0.36, 0.16, 0.62], [0.32, 0.12, 0.98]]]),
        along([[0.28, 0.88 + trot, -0.86], [0.3, 0.52 + hindUp * 0.1, -1.1 - step * side * 0.5 + hind * 0.12], [0.3, 0.12 + hindUp * 0.18, -0.94 - step * side + hind * 0.28]],
          [lie, [[0.32, 0.36, -0.86], [0.44, 0.24, -0.5], [0.42, 0.12, -0.24]]]),
      ]
      k.at({ pos: down }, () => {
        apart(0.2, 0.04, 0, () => { for (const [i, z] of [0.2, -0.13, -0.44].entries()) k.tube([[0.05, 1.42, z], [0.36 - i * 0.03, 1.26, z], [0.42 - i * 0.05, 0.96, z + 0.05], [0.08, 0.68, z + 0.12]], 0.05, 0.036, bleached) })
        apart(0.24, 0.08, 0.14, () => k.ball([0.27, 1.1, 0.58], [0.19, 0.38, 0.2], k.skin ? hull : wood))
        apart(0.22, 0.06, -0.14, () => k.ball([0.24, 1.06, -0.84], [0.2, 0.34, 0.24], k.skin ? hull : wood))
      })
      const [nearLeg, farLeg] = k.skin ? [hullLeg, hullLeg] : [wood, wood]
      apart(0.28, 0.02, 0.14, () => k.tube(front, 0.14, 0.07, nearLeg))
      apart(0.26, 0.02, -0.16, () => k.tube(back, 0.16, 0.07, farLeg))
      const [frontPaw, backPaw] = [front[2]!, back[2]!]
      for (const toe of [-0.1, 0, 0.1]) {
        apart(0.28, 0.02, 0.14, () => k.cone(...claw(toe, frontPaw, 0.02), 0.07, bark))
        apart(0.26, 0.02, -0.16, () => k.cone(...claw(toe, backPaw, 0.02), 0.07, bark))
      }
      k.at({ pos: down }, () => apart(0.22, 0.06, -0.14, () => {
        k.ring([0.43, 1.12, -0.86], 0.09, 0.035, bark, [0, 0, 90])
        k.ball([0.42, 1.12, -0.86], [0.05, 0.08, 0.08], ghost)
      }))
      if (!k.skin) return
      apart(0.28, 0.02, 0.14, () => { k.ball(front[1]!, 0.135, joint); k.ball([frontPaw[0], frontPaw[1] + 0.04, frontPaw[2]], [0.105, 0.05, 0.105], joint) })
      apart(0.26, 0.02, -0.16, () => { k.ball(back[1]!, 0.15, joint); k.ball([backPaw[0], backPaw[1] + 0.04, backPaw[2]], [0.105, 0.05, 0.105], joint) })
      k.at({ pos: down }, () => k.ball([0.3 + howling * 0.24, 1.36, 0.6 + howling * 0.14], [0.12, 0.1, 0.12], joint))
    })
    k.at({ pos: down }, () => {
      apart(0, 0.12, 0.12, () => {
        k.limb([0, 1.3, 0.52], [0, 1.6, 0.76], 0.25, 0.24, wood)
        k.wear([0, 1.7, 0.86], 0.3)
      })
      apart(0, 0.02, 0.2, () => {
        k.ball([0, 0.98, 0.62], [0.2, 0.26, 0.16], socket)
        k.ball([0, 0.98, 0.72], [0.1 + glow, 0.15 + glow, 0.1], ghost)
        k.ring([0, 0.99, 0.72], 0.19, 0.05, bleached, [84, 0, 0])
      })
      const bristle = howling * -0.06 - (p.sad + p.sleep) * 0.1
      for (const [x, y, z, h] of MANE) {
        apart(x * 1.2, 0.1, -0.12, () => k.cone([x, y - 0.1, z], [x * 2.1, y + h * 0.62 + p.cast * 0.08 + wave(p, 0.015, x) + bristle, z - h], 0.14, y > 1.7 ? wood : bark))
      }
      const [bow, ahead] = [p.sleep * 0.72 + p.sad * 0.36 + (p.eat === 1 ? 0.4 : 0), p.sleep * 0.22 + p.sad * 0.12 + (p.eat === 1 ? 0.1 : 0)]
      k.at({ pos: [0, 1.62 - bow + howling * 0.16, 0.76 + ahead + howling * 0.12], rot: [-p.cast * 46 + p.strike * 8 - p.wind * 10 - howling * 46 + p.sad * 20 + (p.eat === 1 ? 14 : 0) - p.joy * 12, 0, p.sleep * 8 + p.rest * wave(p, 6)] }, () => wolfHead(k, p, true))
      apart(0, 0.12, 0.1, () => sprig(k, [0.3, 1.5, 0.52], [0, 40, 0]))
      const [wag, tuck] = [wave(p, 0.08) * (1 + p.joy * 4 + p.walk), lie + p.sad]
      const tail = along([[0, 1.26, -0.96], [0, 1.38, -1.24], [wag, 1.68, -1.38], [wag * 2, 2.02, -1.26]], [tuck, [[0, 1.24, -0.98], [0.1, 1.1, -1.26], [0.2, 0.86, -1.4], [0.34, 0.72, -1.36]]])
      apart(0, 0.1, -0.16, () => {
        k.tube(tail, 0.13, 0.04, wood)
        shoot(k, tail[2]!, p)
        if (k.skin) pennant(k, tail[3]!, p)
      })
    })
    if (howling) around(9, (h, i) => {
      const [near, far] = [spin(h, [0.42, 1.0, 0.42], [0, 0.08, -0.1]), spin(h, [0.74 + (i % 2) * 0.16, 1.16 + (i % 3) * 0.1, 0.74], [0, 0.08, -0.1])]
      k.cone(near, far, 0.12, i % 3 ? ghost : ghostCore)
    }, 12)
  },
})
const claw = (toe: number, [x, y, z]: V3, ahead: number): [V3, V3] => [[x + toe * 0.4, y - 0.03, z + ahead], [x + toe * 1.4, y - 0.09, z + ahead + 0.2]]
const sprig = (k: Rig, pos: V3, rot: V3) => k.at({ pos, rot }, () => {
  for (const [turn, size] of [[-30, 1.1], [40, 1], [100, 1.1], [200, 0.9]] as const) k.at({ rot: [0, 0, turn], scale: size }, () => k.plate(spray, 0.03, leaf))
  k.ball([0, 0.02, 0.06], [0.09, 0.09, 0.05], petal)
})
// In spring it carries the tail very carefully
const shoot = (k: Rig, [x, y, z]: V3, p: Pose) => k.at({ pos: [x - wave(p, 0.08) * (1 + p.joy * 4 + p.walk), y - 1.68, z + 1.38] }, () => {
  k.cone([wave(p, 0.04), 1.54, -1.32], [0.24 + wave(p, 0.06), 1.82, -1.52], 0.06, bark)
  k.plate(spray, 0.03, leaf, { pos: [0.24 + wave(p, 0.06), 1.8, -1.52], rot: [0, 0, 20] })
})
const pennant = (k: Rig, [x, y, z]: V3, p: Pose) => {
  k.ball([x, y, z], 0.07, joint)
  k.plate([[0, 0.14], [0, -0.14], [0.52, 0.02 + wave(p, 0.06)]], 0.04, bunting, { pos: [x, y - 0.1, z], rot: [0, 78 + wave(p, 14), wave(p, 6, 0.2)] })
}
function wolfHead(k: Rig, p: Pose, awake: boolean) {
  const howling = beats(p)[1]
  const jaw = howling * 0.16 + p.joy * 0.05 + (p.eat ? 0.03 : 0)
  k.soft(0.1, () => {
    k.ball([0, 0.08, 0.1], [0.32, 0.27, 0.32], wood)
    k.limb([0, 0.02, 0.28], [0, -0.07, 0.78], 0.19, 0.11, wood)
  })
  k.limb([0, -0.14, 0.2], [0, -0.23 - p.strike * 0.14 - p.cast * 0.12 - jaw, 0.64], 0.13, 0.07, bark)
  k.ball([0, -0.0, 0.88], [0.08, 0.06, 0.06], socket)
  k.both(() => {
    k.plate(splinter, 0.08, wood, { pos: [0.2, 0.24, 0], rot: [-16 - p.hurt * 44 - p.sad * 58 - howling * 30 - p.sleep * 34, 20, -16 - p.sad * 26] })
    k.ball([0.19, 0.11, 0.35], [0.12, 0.09, 0.08], socket)
    k.limb([0.07, 0.15 + p.sad * 0.05 + p.joy * 0.03, 0.44], [0.29, 0.3 - p.sad * 0.08, 0.3], 0.05, 0.045, bark)
    if (awake) k.eye([0.2, 0.12, 0.45], [0.5, 0.08, 1], [0.12, 0.11], { style: p.sad || p.rest ? 'sleepy' : p.joy || p.eat ? 'calm' : 'angry', iris: '#4fcfa4', white: '#d8ffef', dark: '#2e2547', look: [p.rest * wave(p, 1), p.sad * -0.5] })
    k.cone([0.09, -0.12, 0.7], [0.1, -0.27, 0.72], 0.04, tooth)
  })
  if (p.eat) k.at({ pos: [0, -0.3, 0.8], scale: 1.1 }, () => {
    k.limb([0, -0.1, 0], [0, 0.04, 0], 0.12, 0.22, bowl)
    k.ball([0, 0.22, 0], [0.18, 0.04, 0.18], nutShell)
  })
}
// Only what the sea sent back
function wreckage(k: Rig, p: Pose) {
  const [plank, rib] = [k.skin ? hull : wood, bleached]
  for (const [from, to, thick] of [
    [[-0.72, 0.14, 0.3], [0.66, 0.16, 0.5], 0.14], [[-0.5, 0.14, -0.6], [0.86, 0.18, -0.2], 0.15], [[-0.74, 0.34, -0.3], [0.3, 0.42, 0.44], 0.13], [[0.78, 0.34, 0.24], [-0.3, 0.5, -0.5], 0.12], [[-0.2, 0.56, 0.4], [0.5, 0.62, -0.7], 0.12],
  ] as [V3, V3, number][]) k.limb(from, to, thick, thick * 0.6, k.skin ? hullLeg : wood)
  k.ball([-0.36, 0.44, -0.2], [0.34, 0.2, 0.24], plank, [0, 30, 20])
  k.ball([0.42, 0.42, -0.42], [0.3, 0.2, 0.24], plank, [0, -20, -26])
  for (const [x, z, heading, tall] of [[-0.62, 0.1, 20, 1], [-0.44, -0.44, -30, 1.15], [0.62, -0.1, 160, 1], [0.84, -0.5, 200, 0.85]] as const) k.at({ pos: [x, 0.2, z], rot: [0, heading, 0], scale: tall }, () => k.tube([[0, 0, 0], [-0.12, 0.34, 0], [0.02, 0.66, 0], [0.24, 0.84, 0]], 0.055, 0.036, rib))
  for (const [x, z, lean, turn] of [[-0.9, -0.1, 46, 0], [0.98, 0.1, -50, 30], [0.1, -0.86, 10, 0], [-0.86, 0.5, 62, -30]] as const) k.at({ pos: [x, 0.1, z], rot: [0, turn, lean] }, () => k.cone([0, 0, 0], [0, 0.52, 0], 0.13, bark))
  k.at({ pos: [-0.02, 0.62, 0.42], rot: [16, -12, 17] }, () => wolfHead(k, p, false))
  k.wear([0.1, 1.06, 0.12], 0.3, [-24, 0, 14])
  sprig(k, [0.52, 0.72, 0.1], [-30, 30, 0])
  k.tube([[0.36, 0.44, -0.8], [0.62, 0.7, -0.98], [0.7, 1.04, -0.92]], 0.1, 0.04, wood)
  k.plate(spray, 0.03, leaf, { pos: [0.72, 1.04, -0.9], rot: [0, 0, 40] })
  if (k.skin) {
    for (const spot of [[0.66, 0.2, 0.5], [-0.74, 0.36, -0.3], [0.8, 0.36, 0.24]] as V3[]) k.ball(spot, 0.15, joint)
    pennant(k, [0.72, 1.1, -0.92], p)
  }
  // The light has not gone anywhere
  k.ball([0.08, 1.62 + wave(p, 0.04), -0.1], [0.21, 0.24, 0.21], ghost)
  k.ball([0.08, 1.64 + wave(p, 0.04), -0.02], [0.11, 0.13, 0.16], ghostCore)
  for (const [x, y, z, size] of [[-0.04, 1.28, -0.06, 0.08], [0.12, 1.1, -0.16, 0.055], [-0.3, 1.5, 0, 0.05], [0.42, 1.42, -0.1, 0.06]] as const) k.ball([x, y, z], size, ghost)
}

export const GLOOM: Creature[] = [mopewing, dolemoth, requimoth, lurelet, anglurk, hollowulf]
