import { hex, type RGB } from '../../kit/color.ts'
import { house, rope, type LampInks, type WindowInks } from '../../scenes/kit/built.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { bayer, mix, pick, spread, tones, type Ramp } from '../../scenes/kit/color.ts'
import { hangLamps, mangrove } from '../../scenes/kit/landmarks.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glints, glow, haze, mirror } from '../../scenes/kit/light.ts'
import { cloud, fog, sky, stars, streak, tuft } from '../../scenes/kit/nature.ts'

// A little wider than the screen, so the layers can slide, and deep enough for phones
const [W, H, SHORE] = [512, 400, 150]
type Phase = 1 | 2 | 3

interface Mood { sky: string[]; glow: [x: number, width: number, pull: number]; clouds: string[]; stars: number; deep: string[]; amount: number; shine: string; land: string; mist: string; lamp: string; awake: number }
const MOODS: Record<Phase, Mood> = {
  // Any other night in the mire
  1: {
    sky: ['#050818', '#090f2a', '#0f1c40', '#173256', '#264e68', '#437a7c'], glow: [120, 170, 0.12], clouds: ['#0d1836', '#16294e', '#254466', '#40677c'], stars: 150,
    deep: ['#12283f', '#0b1a30', '#081225', '#050b1a', '#040713'], amount: 0.5, shine: '#cfeee2', land: '#12243f', mist: '#5a9490', lamp: '#ffc561', awake: 0.8,
  },
  // Everything it knows, the wrong way up
  2: {
    sky: ['#150a38', '#2b1259', '#4d2080', '#7f3a9c', '#bd62ac', '#f09cb8'], glow: [150, 220, 0.12], clouds: ['#5a2c8c', '#8c4aa8', '#c77ab8', '#f7b4cc'], stars: 230,
    deep: ['#5b2a8a', '#43207a', '#301765', '#220f50', '#170a3c'], amount: 0.34, shine: '#ffe3f4', land: '#3a1a68', mist: '#f0a4cc', lamp: '#ffe08c', awake: 1,
  },
  // So late that it is nearly early
  3: {
    sky: ['#03040d', '#050817', '#0a1024', '#151a33', '#43283a', '#c25f33'], glow: [70, 240, 0.1], clouds: ['#060914', '#0d1222', '#251c2e', '#7a3d34'], stars: 26,
    deep: ['#3a2430', '#1a1526', '#0c0e1d', '#070915', '#04050e'], amount: 0.4, shine: '#ffab63', land: '#080c1b', mist: '#4d3a4c', lamp: '#ffae4a', awake: 0.12,
  },
}

const INK = hex('#050816')
const once = <T>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
const forPhases = (draw: (phase: Phase) => Layer) => ({ 1: once(() => draw(1)), 2: once(() => draw(2)), 3: once(() => draw(3)) })

// Thin and on its back, like the smile of somebody
function moon(face: string[]) {
  const layer = new Layer(76, 60)
  const inks = tones(...face)
  layer.fill(0, 0, 75, 59, (x, y) => {
    const [dx, dy] = [x - 38, y - 22]
    if (Math.hypot(dx, dy) > 30 || Math.hypot(dx, dy + 11) < 28.5) return undefined
    return pick(inks, 0.55 + (dy / 30) * 0.3 - dx / 90 + (noise(x / 6, y / 6, 4) - 0.5) * 0.3)
  })
  return layer
}

// Two lids and a line in the clouds. It dreams of itself as well
function sleepingFace(layer: Layer, x: number, y: number, ink: RGB) {
  const soft = (amount: number) => (px: number, py: number) => (layer.has(px, py) ? mix(layer.color(px, py), ink, amount) : undefined)
  for (const side of [-1, 1]) {
    const middle = x + side * 56
    layer.fill(middle - 30, y - 16, middle + 30, y + 22, (px, py) => {
      const [u, v] = [(px - middle) / 30, (py - y) / 20]
      if (u * u + v * v > 1) return undefined
      return soft(0.1 + 0.14 * Number(v < 0.55 - u * u * 0.9) + (bayer(px, py) - 0.5) * 0.05)(px, py)
    })
    const lid = curve([[middle - 30, y + 2], [middle - 16, y + 13], [middle, y + 17], [middle + 16, y + 13], [middle + 30, y + 2]], 12)
    layer.line(lid, soft(0.8), 2)
    for (const i of [4, 14, 24, 34, 44]) {
      const [lx, ly] = lid[i]!
      layer.line([[lx, ly + 1], [lx + (lx - middle) * 0.24, ly + 8]], soft(0.7))
    }
  }
  layer.line(curve([[x - 74, y + 40], [x - 40, y + 53], [x, y + 57], [x + 40, y + 53], [x + 74, y + 40]], 14), soft(0.55), 2)
}

const heavens = forPhases((phase) => {
  const { sky: colours, glow: [x, width, pull], clouds, stars: many } = MOODS[phase]
  const layer = new Layer(W, H)
  sky(layer, SHORE + 4, spread(15, ...colours), { x, width, pull })
  layer.fill(0, SHORE + 5, W - 1, H - 1, hex(colours.at(-2)!))
  stars(layer, 120, many, phase === 2 ? tones('#a86ac8', '#f3b8e0', '#fff6de') : tones('#33507c', '#86aac8', '#fff6de'), `night ${phase}`)
  const inks = spread(6, ...clouds)
  if (phase === 2) {
    sleepingFace(layer, 132, 80, hex('#ffd9ee'))
    for (const [cx, cy, wide, tall] of [[40, 152, 150, 30], [196, 153, 170, 22], [350, 152, 190, 34], [490, 153, 120, 26]] as const) cloud(layer, cx, cy, wide, tall, inks, `down ${cx}`)
  }
  if (phase === 1) layer.stamp(moon(['#5c7f92', '#a9cdc4', '#f4f2da']), 140, 12)
  if (phase === 3) layer.stamp(moon(['#5c3a44', '#c07a58', '#ffd49a']), 28, 96)
  const next = random(`veils ${phase}`)
  const [veils, high, low] = phase === 3 ? [16, 84, 62] : phase === 2 ? [6, 96, 40] : [9, 66, 70]
  for (let i = 0; i < veils; i++) streak(layer, next() * W, high + next() * low, 70 + next() * 150, inks, `veil ${phase} ${i}`, 2 + next() * 2.4)
  return layer
})

const night = (land: string, light: number): Ramp => spread(7, '#060a1a', land, '#' + ['#1d3557', '#5a3488', '#1c1b2e'][light - 1]!.slice(1), ['#3c6278', '#a868b4', '#4a3236'][light - 1]!)
interface Home { x: number; floor: number; width: number; height: number; flip?: boolean; storeys?: number }
const HOMES: Home[] = [
  { x: 12, floor: 128, width: 30, height: 14 }, { x: 58, floor: 118, width: 34, height: 22, storeys: 2, flip: true }, { x: 104, floor: 126, width: 26, height: 13 }, { x: 142, floor: 112, width: 36, height: 24, storeys: 2 },
  { x: 192, floor: 124, width: 28, height: 15, flip: true }, { x: 304, floor: 122, width: 30, height: 16 }, { x: 392, floor: 116, width: 36, height: 23, storeys: 2, flip: true }, { x: 446, floor: 126, width: 30, height: 14 },
]

// Lanternmire from below: stilts first, then the lamps, then everybody who is still up
function town(phase: Phase) {
  const { land, lamp, awake, mist } = MOODS[phase]
  const layer = new Layer(W, SHORE + 2)
  const wood = night(land, phase)
  const bright = hex(lamp)
  const lit: WindowInks = { frame: wood[0]!, pane: bright, bright: mix(bright, hex('#ffffff'), 0.45) }
  const dark: WindowInks = { frame: wood[0]!, pane: wood[1]!, bright: wood[3]! }
  const iron: LampInks = { iron: wood[0]!, glass: awake > 0.5 ? bright : wood[2]!, core: awake > 0.5 ? lit.bright : wood[3]! }
  const inks = { bark: wood, leaf: spread(6, '#060c1c', land, ['#1f4a55', '#6a3a94', '#1d1c2c'][phase - 1]!, ['#3c7468', '#b46cb4', '#3a2c34'][phase - 1]!) }
  for (const [x, height, lean] of [[-4, 78, 0.05], [250, 74, -0.08], [368, 66, 0.06], [508, 90, -0.06]] as const) mangrove(layer, x, SHORE + 1, height, inks, `tree ${x}`, { lean, reach: 0.9 })
  const next = random('homes')
  const lamps: Point[] = []
  HOMES.forEach(({ x, floor, width, height, flip, storeys = 1 }, i) => {
    for (let leg = 0; leg < 4; leg++) {
      const foot = x + 2 + (leg * (width - 4)) / 3
      layer.line([[foot, floor], [foot + (leg - 1.5) * 1.4, SHORE + 1]], pick(wood, leg % 2 ? 0.25 : 0.42), 1.6)
    }
    layer.line([[x + 3, SHORE - 5], [x + width - 3, floor + 4]], wood[1]!)
    house(layer, { x, base: floor, width, height, flip, storeys, walls: wood.slice(1, 6), tiles: spread(5, '#070b1b', land, ['#27496a', '#7a4a9e', '#2a2338'][phase - 1]!), windows: next() < awake ? lit : dark, dark, seed: `home ${i}`, gap: 7, pane: 3 })
    layer.rect(x - 4, floor, width + 8, 2, wood[4]!)
    layer.rect(x - 4, floor + 2, width + 8, 1, wood[0]!)
    if (phase !== 3 || i === 3) lamps.push([x + width / 2 + 9, floor + 3])
  })
  for (let i = 0; i + 1 < HOMES.length; i++) {
    const [from, to] = [HOMES[i]!, HOMES[i + 1]!]
    if (to.x - from.x > 90) continue
    rope(layer, [from.x + from.width + 3, from.floor], [to.x - 3, to.floor], 5, wood[2]!, 1.6)
    rope(layer, [from.x + from.width + 3, from.floor - 6], [to.x - 3, to.floor - 6], 5, wood[1]!)
  }
  if (phase === 3) Object.assign(iron, { glass: bright, core: lit.bright })
  const burning = hangLamps(layer, lamps, 5, iron)
  haze(hex(mist), (_x, y) => Math.max(0, (y - 104) / 46) * (phase === 3 ? 0.22 : 0.34), true)(layer)
  for (const [x, y] of burning) glow(layer, x, y - 1, 13, bright, { strength: 0.6, rings: 4 })
  return layer
}

const upsideDown = (source: Layer) => {
  const layer = new Layer(source.width, source.height)
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) if (source.has(x, y)) layer.set(x, source.height - 1 - y, source.color(x, y))
  return layer
}
const fars = forPhases((phase) => {
  const layer = new Layer(W, H)
  layer.stamp(phase === 2 ? upsideDown(town(2)) : town(phase), 0, phase === 2 ? HANGS : 0)
  return layer
})
// Phones see where the town begins: at the lake above
const HANGS = -8
const CEILING = 60
function hanging() {
  const layer = new Layer(W, H + CEILING)
  layer.stamp(fars[2](), 0, CEILING)
  layer.stamp(upsideDown(town(2)), 0, CEILING + HANGS)
  const [line, deep, shine] = [CEILING + HANGS, hex('#1c0e48'), hex('#f0a4cc')]
  for (let y = 0; y < line; y++) for (let x = 0; x < W; x++) {
    const up = line - y
    const seen = Math.min(H, line + up + Math.round((noise(x / 14, y, 5) - 0.5) * 4))
    if (layer.has(x, seen)) layer.set(x, y, mix(layer.color(x, seen), deep, 0.45 + up / 130))
    if (up < 40 && noise(x / 22, y * 1.7, 9) > 0.7 + up / 160) layer.set(x, y, mix(deep, shine, 0.6 - up / 80))
  }
  return layer
}

// Still, black, and as deep as you like
const lakes = forPhases((phase) => {
  const { deep, amount, shine, mist, lamp } = MOODS[phase]
  const layer = new Layer(W, H)
  layer.stamp(heavens[phase]())
  layer.stamp(fars[phase]())
  mirror(layer, SHORE, H - 1, { deep: spread(7, ...deep), seed: 6 + phase, amount, wobble: 1.6 })
  glints(layer, SHORE + 1, H - 1, hex(shine), { seed: 21 + phase, share: 0.13, amount: phase === 3 ? 0.62 : 0.4 })
  glints(layer, SHORE + 20, H - 1, hex(deep.at(-1)!), { seed: 40, share: 0.2, amount: 0.5 })
  fog(layer, SHORE + 2, phase === 2 ? 9 : 6, hex(mist), 11 + phase, phase === 3 ? 0.24 : 0.36)
  for (const [x, y, size] of LEAVES) leaf(layer, x, y, size, phase)
  if (phase === 3) glow(layer, 60, SHORE + 3, 90, hex(lamp), { strength: 0.32, rings: 5, flat: 0.16 })
  // Only the water is kept, the sky has a layer of its own
  for (let y = 0; y < SHORE; y++) for (let x = 0; x < W; x++) layer.set(x, y, [0, 0, 0], 0)
  return layer
})

const LEAVES: [x: number, y: number, size: number][] = [[24, 172, 9], [70, 163, 6], [214, 168, 7], [234, 182, 11], [196, 159, 4], [148, 161, 4], [470, 176, 10], [500, 166, 7], [430, 162, 5], [16, 214, 19], [492, 222, 21], [226, 226, 17], [60, 262, 24], [440, 276, 26], [260, 290, 28], [150, 330, 30], [360, 344, 32]]
const PADS: Record<Phase, string[]> = { 1: ['#0c2430', '#1b4a4a', '#34735c', '#6fa878'], 2: ['#2a1560', '#54307f', '#8a559a', '#d79ac0'], 3: ['#080d18', '#16211f', '#2c352c', '#8a5a3c'] }
// Round, with a slit, seen from the side of the water
function leaf(layer: Layer, x: number, y: number, size: number, phase: Phase) {
  const ramp = spread(6, ...PADS[phase])
  const [rx, ry, slit] = [size, size * 0.34, (x * 0.7) % 6.28]
  layer.ellipse(x, y + 1.4, rx + 1, ry + 0.8, (px, py) => (layer.has(px, py) ? mix(layer.color(px, py), INK, 0.6) : undefined))
  layer.ellipse(x, y, rx, ry, (px, py) => {
    const [u, v] = [(px - x) / rx, (py - y) / ry]
    const angle = Math.atan2(v, u)
    if (Math.abs(((angle - slit + 9.42) % 6.28) - 3.14) < 0.24 && Math.hypot(u, v) > 0.12) return undefined
    return pick(ramp, 0.6 - v * 0.16 - u * 0.14 + (Math.hypot(u, v) > 0.84 ? 0.22 : 0) - (Math.abs(Math.sin(angle * 4.5)) < 0.16 ? 0.2 : 0))
  })
}

const [NEAR_W, NEAR_H] = [150, 288]
const NEAR: Record<Phase, { ramp: string[]; rim: string; leaf: string[] }> = {
  1: { ramp: ['#04060f', '#0a1122', '#142238', '#24405a'], rim: '#4b8590', leaf: ['#071420', '#10302f', '#1f5148'] },
  2: { ramp: ['#10062a', '#200e48', '#381a6a', '#65358e'], rim: '#e08cc4', leaf: ['#1b0c40', '#432070', '#7a3f94'] },
  3: { ramp: ['#020308', '#06080f', '#0d1019', '#211a22'], rim: '#a5583a', leaf: ['#05070d', '#0e1213', '#23201c'] },
}
// On phones the water goes on below them
const DEEPER = 72
function intoTheWater(side: Layer) {
  const layer = new Layer(NEAR_W, NEAR_H + DEEPER)
  layer.stamp(side, 0, 0)
  const last = NEAR_H - 1
  for (let y = NEAR_H; y < NEAR_H + DEEPER; y++) for (let x = 0; x < NEAR_W; x++)
    if (side.has(x, last) && bayer(x, y) > (y - NEAR_H) / DEEPER) layer.set(x, y, side.color(x, last))
  return layer
}
// Roots that close above it like the hood of a cradle
function nearSide(left: boolean, phase: Phase) {
  const layer = new Layer(NEAR_W, NEAR_H)
  const { ramp: colours, rim, leaf: green } = NEAR[phase]
  const ramp = spread(6, ...colours)
  const at = (x: number, y: number): Point => [left ? x : NEAR_W - 1 - x, y]
  const root = (points: Point[], thick: number) => {
    const path = curve(points, 24)
    layer.line(path, ramp[1]!, (t) => thick * (1 - t * 0.62))
    layer.line(path.map(([x, y]): Point => [x - thick * 0.2, y - thick * 0.14]), ramp[2]!, (t) => thick * 0.52 * (1 - t * 0.62))
    layer.line(path.map(([x, y], i): Point => [x + Math.sin(i * 0.7) * thick * 0.16, y]), ramp[0]!, 1)
    return path
  }
  root([at(-16, 292), at(-10, 196), at(-2, 110), at(26, 44), at(82, 6), at(146, -8)], 25)
  const bough = root([at(-10, 170), at(8, 96), at(48, 50), at(104, 34)], 13)
  root([at(4, 292), at(6, 226), at(-6, 150)], 14)
  root([at(20, 292), at(18, 262), at(2, 214)], 9)
  layer.rim(hex(rim), ramp[0]!, 0.5)
  const moss = spread(5, ...green)
  const next = random(`moss ${left}`)
  for (let i = 0; i < 15; i++) {
    const [x, y] = bough[Math.floor(14 + next() * (bough.length - 16))]!
    const long = 10 + next() * 34
    layer.line(curve([[x, y + 3], [x + (next() - 0.5) * 4, y + long * 0.5], [x + (next() - 0.5) * 7, y + long]], 6), pick(moss, 0.3 + next() * 0.6), (t) => 2.4 - t * 1.6)
  }
  const [reeds] = at(20, 0)
  tuft(layer, reeds, 290, 62, moss, `reeds ${left}`, left ? 7 : -7)
  for (const [dx, tall] of [[4, 74], [16, 92], [30, 66]] as const) {
    const [x] = at(16 + dx, 0)
    const [tx, ty] = [x + (left ? 6 : -6), 292 - tall]
    layer.line(curve([[x, 292], [x + (left ? 1 : -1), 292 - tall * 0.5], [tx, ty]], 8), moss[2]!)
    layer.line([[tx, ty + 3], [tx - (left ? 1 : -1), ty + 17]], ramp[4]!, 4)
    layer.line([[tx, ty - 5], [tx, ty + 2]], moss[3]!)
  }
  return layer
}

export const ARENA_PICTURES: Record<string, () => Layer> = Object.fromEntries(([1, 2, 3] as const).flatMap((phase) => [
  [`sky${phase}`, heavens[phase]], [`far${phase}`, phase === 2 ? hanging : fars[phase]], [`lake${phase}`, lakes[phase]],
  [`near-left${phase}`, () => intoTheWater(nearSide(true, phase))], [`near-right${phase}`, () => intoTheWater(nearSide(false, phase))],
])) as Record<string, () => Layer>
