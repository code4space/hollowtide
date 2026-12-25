import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix, pick, type Ramp, spread } from '../../scenes/kit/color.ts'
import type { Layer } from '../../scenes/kit/layer.ts'
import { bottleKiln, mangrove, shards, smokestack, stack, turned } from '../../scenes/kit/landmarks.ts'
import { cloud, palm, tuft } from '../../scenes/kit/nature.ts'
import { drybell as drybellArt, lanternmire as mireArt, stillwater as stillArt, vane as vaneArt } from '../../scenes/map/index.ts'
import { net, patches } from '../../scenes/map/kit.ts'
import { DRYBELL, KILN, LANTERNMIRE, STILLWATER, VANE } from '../../scenes/palettes.ts'
import { type Pieces, veil } from '../kit.ts'
import { enclosed, fieldsOf } from './field.ts'
import { isleOf } from './isles.ts'
import { along, everywhere, grow, H, shallows, soil, trodden, world } from './kit.ts'

const stone = (bit: Layer, x: number, y: number, size: number, ramp: Ramp) => bit.ellipse(x, y - size * 0.4, size * 0.9, size * 0.55, (px, py) => pick(ramp, 0.9 - (px - x + (py - y) * 1.6) / (size * 2.4) - 0.5))
const cap = (bit: Layer, x: number, y: number) => {
  bit.rect(x - 1, y - 3, 2, 4, LANTERNMIRE.petal[3]!)
  bit.ellipse(x - 0.5, y - 4.6, 3.6, 2.4, (px) => LANTERNMIRE.cap[px < x ? 4 : 2])
}
const lily = (bit: Layer, x: number, y: number, i: number) => {
  bit.ellipse(x, y, 3 + (i % 3) * 0.8, 1.9, (px, py) => (px > x + 1 && py === y ? undefined : pick(LANTERNMIRE.lily, py < y ? 0.8 : 0.5)))
  if (i % 3 === 0) bit.sprite(['.p.', 'pwp'], { p: LANTERNMIRE.petal[2]!, w: LANTERNMIRE.petal[3]! }, x - 2, y - 2)
}
const columns = (bit: Layer, x: number, y: number, i: number) => [-3, 0, 3].forEach((dx, n) => {
  const tall = 4 + noise(i * 2.3, n, 77) * 9
  bit.rect(x + dx - 1, y - tall, 3, tall + 1, KILN.rock[2]!)
  bit.rect(x + dx - 1, y - tall, 1, tall + 1, KILN.rock[4]!)
  bit.rect(x + dx - 1, y - tall, 3, 1, KILN.rock[5]!)
})
const buoy = (bit: Layer, x: number, y: number) => bit.sprite(['..l..', '..i..', '.i.i.', '.iii.', 'occcr', '.ccr.'], { l: hex('#ffe9a0'), i: hex('#2a2850'), o: hex('#ffc08a'), c: hex('#ee8a5e'), r: hex('#b8504a') }, x - 2, y - 5)

function drybell() {
  const isle = isleOf('drybell')
  const fields = fieldsOf(isle, { node: 25, trail: 21, rough: 7 })
  const layer = world()
  shallows(layer, fields.out, { tint: hex('#8fdcd2'), foam: hex('#f4fff4') })
  soil(layer, fields.out, { ramp: DRYBELL.sand, cliff: spread(3, '#a5714f', '#d9a873'), ink: hex('#8a5a4c'), high: 3, rim: hex('#fff6d8'), bias: 0.62 })
  // Dune turf keeps to the middle
  const turf = spread(5, '#7fae62', '#9fc270', '#c2d583')
  everywhere((x, y) => {
    const deep = -fields.out(x, y) - 11 + (noise(x / 9, y / 7, 71) - 0.5) * 16
    if (deep > 0 && fields.toTrail(x, y) > 7) layer.set(x, y, deep < 1.2 ? hex('#a08f58') : pick(turf, 0.5 + (noise(x / 6, y / 4, 72) - 0.5) * 1.1))
  })
  trodden(layer, fields, { worn: spread(4, '#b98a5c', '#d2a673', '#e2ba86'), edge: hex('#8a5f44') })
  const leaf = { trunk: DRYBELL.wood, leaf: DRYBELL.bush }
  grow(layer, 'drybell', fields, hex('#3d3150'), [
    { half: 9, count: 16, on: 'land', from: 1, draw: (bit, x, y, i) => palm(bit, x, y, 15 + (i % 3) * 3, i % 2 ? 4 : -4, leaf, `p${i}`) },
    { half: 4, count: 22, on: 'land', draw: (bit, x, y, i) => tuft(bit, x, y, 5 + (i % 3), DRYBELL.bush, `t${i}`, 1) },
    { half: 4, count: 9, on: 'water', from: 5, to: 20, draw: (bit, x, y, i) => stone(bit, x, y, 4 + (i % 3), DRYBELL.shell) },
  ])
  return layer
}

function lanternmire() {
  const isle = isleOf('lanternmire')
  const fields = fieldsOf(isle, { node: 21, trail: 4, rough: 9, grain: 12, extra: [[62, 128, 16], [122, 188, 18], [210, 60, 14], [190, 196, 16], [286, 178, 15], [28, 176, 14], [150, 60, 10], [318, 208, 12], [334, 60, 12]] })
  const layer = world()
  shallows(layer, fields.out, { tint: hex('#2f7468'), foam: hex('#6fb09a'), wide: 13 })
  soil(layer, fields.out, { ramp: spread(7, '#2c5a50', '#3f7259', '#5c8c61', '#84a96c'), cliff: spread(3, '#172a33', '#3d4a48'), ink: hex('#0b1626'), high: 3, rim: hex('#9dbb78') })
  // Boardwalks, a little crooked
  const [wood, ink] = [LANTERNMIRE.wood, hex('#0b1626')]
  const planks = world()
  along(isle, 1, ({ x, y }, turn) => planks.line([[x - turn.y * 3, y + turn.x * 3], [x + turn.y * 3, y - turn.x * 3]], wood[2]!, 2))
  along(isle, 3, ({ x, y }, turn, i) => planks.line([[x - turn.y * 3.4, y + turn.x * 3.4], [x + turn.y * 3.4, y - turn.x * 3.4]], pick(wood, 0.5 + noise(i, x + y, 5) * 0.26), 2))
  along(isle, 9, ({ x, y }, turn) => { for (const side of [-4, 4]) planks.line([[x - turn.y * side, y + turn.x * side - 2], [x - turn.y * side, y + turn.x * side + 1]], wood[1]!) })
  for (const [dy, share] of [[4, 0.5], [3, 0.6]] as const) planks.each((_color, x, y) => { if (!planks.has(x, y + 1)) veil(layer, x, y + dy, ink, share); return undefined })
  planks.outline(ink)
  layer.stamp(planks)
  grow(layer, 'lanternmire', fields, ink, [
    { half: 10, count: 15, on: 'land', from: -4, draw: (bit, x, y, i) => void mangrove(bit, x, y, 24 + (i % 3) * 4, { bark: LANTERNMIRE.bark.slice(1), leaf: LANTERNMIRE.leaf.slice(1) }, `m${i}`) },
    { half: 4, count: 16, on: 'land', from: 1, draw: (bit, x, y, i) => (i % 3 ? tuft(bit, x, y, 7, LANTERNMIRE.leaf.slice(2), `r${i}`, 1) : cap(bit, x, y)) },
    { half: 5, count: 30, on: 'water', from: 3, to: 60, draw: (bit, x, y, i) => lily(bit, x, y, i) },
  ])
  return layer
}

function kiln() {
  const isle = isleOf('kiln')
  const fields = fieldsOf(isle, { node: 24, trail: 15, rough: 6 })
  const lagoon = enclosed(fields.out)
  const layer = world()
  shallows(layer, fields.out, { tint: hex('#6fb4b0'), foam: hex('#e8f4dc') }, (x, y) => !lagoon(x, y))
  // Molten glass wells up inside the ring
  const fire = patches(spread(5, '#9c2a33', '#d2452f', '#f0702f'), 23, { grain: 12 })
  net(fire, 30, KILN.fire[4]!, { cell: 16, width: 0.09, amount: 0.8 })
  everywhere((x, y) => {
    if (!lagoon(x, y)) return
    const away = fields.out(x, y)
    layer.set(x, y, away < 2 ? hex('#5a1526') : away < 4.5 ? KILN.fire[3]! : fire.color(x % 48, y % 48))
  })
  soil(layer, fields.out, { ramp: spread(7, '#6a4347', '#825450', '#9a6a5c', '#b5866c'), cliff: spread(4, '#2c1830', '#53303d', '#7a4a4c'), ink: hex('#1f1026'), high: 5, rim: hex('#d6a883') })
  trodden(layer, fields, { worn: spread(4, '#c79a76', '#dfb88c', '#f0d2a4'), edge: hex('#4a2a36') })
  // Glass sand glitters where nobody sweeps
  everywhere((x, y) => { if (fields.out(x, y) < -3 && noise(x * 1.7, y * 1.7, 81) > 0.93) layer.set(x, y, noise(x, y, 82) > 0.5 ? KILN.glass[3]! : KILN.rose[4]!) })
  grow(layer, 'kiln', fields, hex('#1f1026'), [
    { half: 8, count: 7, on: 'land', from: 0, draw: (bit, x, y, i) => (i % 2 ? bottleKiln(bit, x, y, 20, KILN.brick, KILN.fire, KILN.iron) : smokestack(bit, x, y, 5, 19, KILN.brick, KILN.rock[1]!)) },
    { half: 5, count: 15, on: 'land', from: 1, draw: (bit, x, y, i) => shards(bit, x, y, 7, i % 3 ? KILN.glass : KILN.rose, `g${i}`, 4) },
    { half: 5, count: 12, on: 'land', from: 1, draw: (bit, x, y, i) => columns(bit, x, y, i) },
    { half: 5, count: 9, on: 'water', from: 5, to: 24, draw: (bit, x, y, i) => (lagoon(x, y) ? undefined : columns(bit, x, y, i)) },
  ])
  return layer
}
const kilnSea = () => net(patches(spread(5, '#2c4a6e', '#33587a', '#3c6684'), 13, { grain: 16, flat: 0.8 }), 14, hex('#6f9fa8'), { cell: 24, width: 0.05, amount: 0.4, gap: 0.45 })

function vane() {
  const isle = isleOf('vane')
  const layer = world()
  const next = (i: number, salt: number) => noise(i * 3.3, salt, 90)
  const far = [[96, 96, 9], [250, 110, 10], [146, 178, 11], [312, 172, 10], [40, 88, 8], [334, 56, 9], [180, 88, 8], [268, 206, 9]] as const
  const tops = [
    ...far.map(([x, y, half]) => ({ x, y, half, tall: 24, seed: x, small: true })),
    ...[...isle.spots, ...isle.secret].map(({ x, y }, i) => ({ x, y, half: 23 + Math.round(next(i, 1) * 5), tall: 34 + Math.round(next(i, 2) * 10), seed: i * 7 + 3, small: false })),
  ].sort((a, b) => a.y - b.y)
  for (const { x, y, half, tall: wanted, seed, small } of tops) {
    const tall = Math.min(wanted, H - 13 - y)
    const rock = world()
    stack(rock, x, y, half * 1.72, y + tall, small ? VANE.stone.map((ink) => mix(ink, hex('#bfc8ea'), 0.35)) : VANE.stone, VANE.turf, seed)
    // A turf roof you can stand on
    const ry = half * 0.42
    everywhere((px, py) => {
      const reach = Math.hypot((px - x) / half, (py - y) / ry) + (noise(px / 4, py / 3, seed) - 0.5) * 0.24
      if (reach < 1) rock.set(px, py, reach > 0.86 && py < y ? VANE.turf[5]! : pick(VANE.grass, 0.5 + (noise(px / 5, py / 3, seed + 4) - 0.5) * 0.9 - (px - x) / half * 0.12))
      else if (reach < 1.1 && py > y) rock.set(px, py, VANE.turf[1]!)
    })
    rock.outline(hex('#3c4078'))
    layer.stamp(rock)
    // Cloud hides the foot
    const seedless = `foot${seed}`
    cloud(layer, x - half * 0.3, y + tall + 5, half * 1.7, 9, VANE.cloud.slice(1), seedless)
    cloud(layer, x + half * 0.5, y + tall + 7, half * 1.3, 8, VANE.cloud.slice(2), `${seedless}b`)
  }
  const greens = VANE.turf.slice(1)
  for (const { x, y, half, small, seed } of tops) if (!small) for (const [dx, dy] of [[-0.72, 0.02], [0.7, -0.08], [0.5, 0.26]] as const) tuft(layer, Math.round(x + dx * half), Math.round(y + dy * half + 2), 5, greens, `v${seed}${dx}`, 2)
  isle.trails.forEach((path) => {
    const inner = path.filter((point) => [path[0]!, path.at(-1)!].every((end) => Math.hypot((end.x - point.x) / 21, (end.y - point.y) / 9) > 1))
    if (inner.length < 6) return
    const bridge = world()
    inner.forEach(({ x, y }, i) => {
      const sag = Math.sin((i / (inner.length - 1)) * Math.PI) * 5
      const next = inner[Math.min(inner.length - 1, i + 1)]!
      const steep = Math.abs(next.y - y) > Math.abs(next.x - x)
      for (let d = -3; d <= 3; d++) bridge.dot(x + (steep ? d : 0), y + sag + (steep ? 0 : d), i % 3 === 2 ? VANE.wood[1]! : pick(VANE.wood, 0.78 - d * 0.06))
      const ends = i < 3 || i > inner.length - 4
      if (ends) return
      if (i % 6 === 0) for (const d of [-4, 4]) bridge.line([[x + (steep ? d : 0), y + sag + (steep ? 0 : d)], [x + (steep ? d : 0), y + sag + (steep ? 0 : d) - 4]], VANE.wood[0]!)
      for (const d of [-4, 4]) bridge.dot(x + (steep ? d : 0), y + sag + (steep ? 0 : d) - 4, VANE.wood[0]!)
    })
    bridge.outline(hex('#3c4078'))
    layer.stamp(bridge)
  })
  return layer
}

function stillwater() {
  const isle = isleOf('stillwater')
  const BLOCK = 8
  const rough = fieldsOf(isle, { node: 24, trail: 13, rough: 4 })
  // Masons work on a grid
  const out = (x: number, y: number) => rough.out(Math.floor(x / BLOCK) * BLOCK + 4, Math.floor(y / BLOCK) * BLOCK + 4)
  const fields = { ...rough, out }
  const layer = world()
  shallows(layer, rough.out, { tint: hex('#4f93b8'), foam: hex('#cdeef0') })
  const stone = spread(7, '#4d5a8c', '#6574a4', '#7f8fb8', '#a3b3cc')
  const terrace = world()
  everywhere((x, y) => {
    if (out(x, y) < 0) {
      const [row, down] = [Math.floor(y / BLOCK), y % BLOCK]
      const along = (x + (row % 2) * BLOCK) % (BLOCK * 2)
      const luck = noise(Math.floor((x + (row % 2) * BLOCK) / (BLOCK * 2)) * 5.3, row * 3.7, 61)
      const seam = down === BLOCK - 1 || along === BLOCK * 2 - 1
      terrace.set(x, y, seam ? stone[0]! : down === 0 || along === 0 ? pick(stone, 0.62 + luck * 0.4) : pick(stone, 0.28 + luck * 0.55 + (noise(x / 3, y / 3, 62) - 0.5) * 0.12))
      return
    }
    for (let up = 1; up <= 7; up++) if (out(x, y - up) < 0) {
      terrace.set(x, y, up === 1 ? stone[6]! : pick(STILLWATER.stone, 0.42 - up * 0.045 - (x % BLOCK === 0 ? 0.16 : 0)))
      return
    }
  })
  terrace.outline(hex('#101a48'))
  layer.stamp(terrace)
  // A laid way with a brass seam
  everywhere((x, y) => {
    if (!layer.has(x, y) || out(x, y) >= 0) return
    const away = Math.min(rough.toTrail(x, y), rough.toKnown(x, y) - 9)
    if (away < 3.4) layer.set(x, y, pick(spread(4, '#9fadca', '#b9c4d8', '#d3dade'), 0.4 + noise(Math.floor(x / 4), Math.floor(y / 4), 63) * 0.6))
    else if (away < 4.4) layer.set(x, y, STILLWATER.brass[3]!)
  })
  grow(layer, 'stillwater', fields, hex('#101a48'), [
    { half: 4, count: 14, on: 'land', from: 0, draw: (bit, x, y, i) => turned(bit, x, y, 11 + (i % 4) * 4, { ramp: STILLWATER.stone, half: (v) => (v < 0.14 || v > 0.88 ? 3.4 : 2.4) }) },
    { half: 5, count: 12, on: 'water', from: 3, to: 14, draw: (bit, x, y, i) => shards(bit, x, y, 8, spread(5, '#2b6f96', '#7cc8cf', '#eafcf2'), `w${i}`, 5) },
    { half: 4, count: 9, on: 'water', from: 15, to: 60, draw: (bit, x, y) => buoy(bit, x, y) },
  ])
  return layer
}

const seas: Record<string, () => Layer> = { drybell: drybellArt.sea, lanternmire: mireArt.sea, kiln: kilnSea, vane: vaneArt.sea, stillwater: stillArt.sea }
export const GROUNDS: Pieces = { ...Object.fromEntries(Object.entries({ drybell, lanternmire, kiln, vane, stillwater }).map(([id, draw]) => [`ground-${id}`, draw])), ...Object.fromEntries(Object.entries(seas).map(([id, draw]) => [`sea-${id}`, draw])) }
