import { hex, type RGB } from '../../kit/color.ts'
import { chimney, rope } from '../../scenes/kit/built.ts'
import { facets, fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones, type Ramp } from '../../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glints, glow, haze } from '../../scenes/kit/light.ts'
import { lumps, ridge, rock, stars, streak } from '../../scenes/kit/nature.ts'

const [W, H, HORIZON] = [512, 400, 150]
// More sky than ground, for whoever stands under a tall screen
const ABOVE = 240
type Phase = 1 | 2 | 3

interface Mood {
  sky: string[]; clouds: string[]; hills: string[]; brick: string[]; plates: string[]; mist: string
  smoke: string[]; window: string; stars: number; rim: string
}
const MOODS: Record<Phase, Mood> = {
  // Night, and everything is shut
  1: {
    sky: ['#0b0a26', '#14113a', '#221a52', '#392a68', '#5c3d78', '#8a5880', '#b9787e'], clouds: ['#1b1542', '#2c2058', '#45306c', '#66457c'],
    hills: ['#120e2e', '#1d1640', '#2d2152', '#43305f'], brick: ['#1c1232', '#35203f', '#58324a', '#7c4a52', '#a26a5c'], plates: ['#17122f', '#221a40', '#30254f', '#43335f', '#5c4672', '#8a6b8c'],
    mist: '#6a4a78', smoke: ['#1f1846', '#34275f', '#4f3a74', '#745582'], window: '#ffb04a', stars: 330, rim: '#8f95d8',
  },
  // Its glow is on the smoke now
  2: {
    sky: ['#17061f', '#300a2c', '#551234', '#861f35', '#b93a33', '#e2643a', '#f79a50'], clouds: ['#2b0b2a', '#551631', '#8c2a35', '#cf5238'],
    hills: ['#16061c', '#290b26', '#43122c', '#611f31'], brick: ['#1d0820', '#3b0f2a', '#6a1f30', '#9b3a35', '#d2643c'], plates: ['#170a22', '#24102e', '#35183a', '#4b2345', '#693350', '#a0545a'],
    mist: '#b04038', smoke: ['#2a0c28', '#4a142f', '#7a2734', '#bd4a38'], window: '#ffe07a', stars: 0, rim: '#ff8a4a',
  },
  // Nothing is dark any more except what stands before it
  3: {
    sky: ['#4d1022', '#8a1f27', '#c4402a', '#ec7430', '#fba844', '#ffd670', '#fff3b8'], clouds: ['#6d1826', '#a93029', '#e0602e', '#ffa544'],
    hills: ['#2a0a1c', '#451020', '#6a1b26', '#96302a'], brick: ['#260818', '#47101f', '#7a2026', '#b43f2c', '#ee7a38'], plates: ['#220a1e', '#341026', '#4d1a2d', '#6e2934', '#98403a', '#d87848'],
    mist: '#ffb65a', smoke: ['#5a1424', '#93282a', '#cf522e', '#ff9440'], window: '#fffbd8', stars: 0, rim: '#ffc060',
  },
}
const HOT = tones('#a82a22', '#e4502a', '#ff8a34', '#ffc04a', '#ffe88a', '#fffdf0')

function heaven(phase: Phase) {
  const { sky: colours, clouds, stars: many } = MOODS[phase]
  const layer = new Layer(W, H)
  const ramp = spread(phase === 1 ? 15 : 18, ...colours)
  const low = ABOVE + HORIZON + 6
  layer.fill(0, 0, W - 1, H - 1, (x, y) => dither(ramp, y < ABOVE - 40 ? 0 : ((y - ABOVE + 40) / (low - ABOVE + 40)) * (1 + 0.16 * Math.exp(-(((x - 330) / 170) ** 2))), x, y))
  if (many) stars(layer, ABOVE + 104, many, tones('#4f4690', '#a698d8', '#fff0de'), 'kiln stars')
  const [inks, next] = [spread(6, ...clouds), random(`furnace ${phase}`)]
  for (let i = 0; i < [0, 9, 26, 20][phase]!; i++) streak(layer, next() * W, ABOVE - 60 + next() ** 0.6 * 196, 70 + next() * 170, inks, `kiln ${phase} ${i}`, phase === 1 ? 2 + next() * 2 : 3 + next() * 7)
  return layer
}

const MOONS: Record<Phase, [face: string[], halo: string, band: string]> = {
  1: [['#a08bb4', '#cbb6c8', '#ecdccf', '#fbf0d8', '#fffbea'], '#8a5f98', '#5c3d78'],
  2: [['#8f2430', '#c2442f', '#e8743a', '#ffa650', '#ffd07a'], '#d04832', '#6a182f'],
  3: [['#ffb850', '#ffd670', '#ffec9c', '#fff8cc', '#ffffff'], '#ffe08a', '#f08a38'],
}
// Broad, and always right behind it, with the smoke of the kilns across
function moon(phase: Phase) {
  const [size, r] = [176, 60]
  const layer = new Layer(size, size)
  const middle = size / 2
  const [colours, halo, band] = MOONS[phase]
  const face = tones(...colours)
  for (const [reach, amount] of [[86, 0.12], [76, 0.22], [67, 0.36]] as const) layer.ellipse(middle, middle, reach, reach, (x, y) =>
    ((1 - Math.hypot(x - middle, y - middle) / reach) * 3.2 + amount > bayer(x, y) + 0.34 ? mix(hex(MOODS[phase].sky[3]!), hex(halo), amount * 1.9) : undefined))
  layer.ellipse(middle, middle, r, r, (x, y) => {
    const [dx, dy] = [(x - middle) / r, (y - middle) / r]
    const seas = fbm(x / 21 + 30, y / 17 + 4, 33) + noise(x / 7, y / 6, 9) * 0.12
    return pick(face, 0.96 - Math.max(0, seas - 0.5) * 2 - Math.max(0, dx * 0.5 + dy * 0.66) ** 2 * 0.5)
  })
  const next = random(`moon ${phase}`)
  for (let i = 0; i < [0, 4, 9, 3][phase]!; i++) {
    const [y, tall, seed] = [middle - 34 + next() * 92, 1.5 + next() * (phase === 2 ? 5 : 2.4), i * 7 + phase]
    layer.fill(0, y - tall * 2, size - 1, y + tall * 2, (x, py) => {
      const body = tall * (0.3 + noise(x / 24 + 9, 1, seed) * 1.6) - Math.abs(py - y - Math.sin(x / 26 + i) * 2.4)
      return body > 0 && Math.hypot(x - middle, py - middle) < r + 8 ? mix(layer.color(x, py), hex(band), body > 1 ? 0.78 : 0.46) : undefined
    })
  }
  return layer
}

// Smoke stands nearly straight, there is no wind down here
function plume(layer: Layer, x: number, y: number, tall: number, wide: number, lean: number, ramp: Ramp, seed: number) {
  const balls = Array.from({ length: Math.ceil(tall / (wide * 0.6)) }, (_, i, { length } = { length: Math.ceil(tall / (wide * 0.6)) }) => {
    const t = i / Math.max(1, length - 1)
    return { x: x + lean * t ** 1.6 + (noise(i * 1.7, 3, seed) - 0.5) * wide * (0.5 + t * 1.8), y: y - t * tall, r: wide * (0.36 + t * 0.9) * (0.8 + noise(i * 2.3, 8, seed) * 0.45) }
  })
  lumps(layer, balls.reverse(), ramp, { seed, grain: Math.max(2, wide * 0.4), rough: 0.26 })
}

// Bellied like a bottle, that is what they are called
function kiln(layer: Layer, x: number, base: number, size: number, { brick, window }: Mood, phase: Phase, seed: number) {
  const ramp = spread(8, ...brick)
  const half = (t: number) => size * (t < 0.12 ? 0.33 : 0.31 * (1 - ((t - 0.12) / 0.88) ** 1.5) + 0.075) + (t > 0.95 ? size * 0.02 : 0)
  layer.fill(x - size * 0.4, base - size, x + size * 0.4, base, (px, py) => {
    const t = (base - py) / size
    const across = (px + 0.5 - x) / half(t)
    if (Math.abs(across) > 1) return undefined
    const course = size > 34 && (py % 3 === 0 || (px + (Math.floor(py / 3) % 2) * 2) % 5 === 0)
    const hoop = Math.abs(t - 0.34) < 0.014 || Math.abs(t - 0.66) < 0.014
    return pick(ramp, 0.62 - across * 0.36 - (course ? 0.09 : 0) - (hoop ? 0.3 : 0) + (noise(px / 2, py / 2, seed) - 0.5) * 0.14 - (t > 0.9 ? 0.28 : 0))
  })
  const [light, core] = [hex(window), HOT[5]!]
  const door = size * 0.11
  layer.ellipse(x, base - door * 0.7, door, door * 1.35, (px, py) => (py > base ? undefined : Math.abs(px - x) < door * 0.45 ? core : light))
  for (const [at, side] of [[0.44, -0.4], [0.44, 0.34], [0.58, 0]] as const) layer.rect(x + side * half(at), base - size * at, Math.max(1, size * 0.045), Math.max(1, size * 0.06), light)
  glow(layer, x, base - door, size * 0.42, hex('#ff8a34'), { strength: phase === 1 ? 0.4 : 0.6, rings: 4 })
  if (phase === 1) return
  layer.rect(x - half(0.97), base - size - 1, half(0.97) * 2, 2, light)
}
function jet(layer: Layer, x: number, y: number, tall: number, wide: number, seed: number) {
  for (const [share, ink] of [[1, HOT[1]!], [0.74, HOT[2]!], [0.5, HOT[3]!], [0.28, HOT[5]!]] as const) layer.fill(x - wide * 2, y - tall * share, x + wide * 2, y, (px, py) => {
    const t = (y - py) / (tall * share)
    const sway = Math.sin(t * 5 + seed) * wide * 0.4 * t + (noise(1, py / 4, seed) - 0.5) * wide * t
    return Math.abs(px - x - sway) < wide * share ** 0.5 * (0.55 + Math.sin(Math.min(1, t * 1.3) * Math.PI) * 0.6) * (1 - t) ** 0.5 ? ink : undefined
  })
}

// Works all the way round the lagoon: x, foot, size
const WORKS: [number, number, number][] = [[28, 147, 46], [66, 150, 62], [112, 148, 38], [158, 150, 30], [196, 151, 24], [268, 151, 22], [424, 150, 34], [462, 149, 56], [500, 147, 42]]
function works(phase: Phase) {
  const mood = MOODS[phase]
  const layer = new Layer(W, H)
  const smoke = spread(6, ...mood.smoke)
  const tall = [0, 74, 96, 60][phase]!
  WORKS.forEach(([x, base, size], i) => { if (i % 2 || phase > 1) plume(layer, x, base - size - (phase === 3 ? size * 0.7 : 2), tall * (0.6 + noise(i * 3, 1, 5) * 0.8), size * (phase === 1 ? 0.13 : 0.24), phase === 1 ? 14 : 34, smoke, i + 3) })
  haze(hex(mood.sky[3]!), 0.3)(layer)
  const rim = new Layer(W, H)
  ridge(rim, [[-6, 128], [40, 134], [92, 138], [140, 142], [210, 147], [300, 149], [390, 145], [440, 137], [486, 131], [518, 126]], 153, spread(6, ...mood.hills), { grain: 6, seed: 12, tall: 1.4 })
  layer.stamp(rim)
  WORKS.forEach(([x, base, size], i) => {
    const one = new Layer(W, H)
    kiln(one, x, base, size, mood, phase, i)
    haze(hex(mood.mist), Math.max(0, 0.42 - size / 130))(one)
    layer.stamp(one)
    if (phase === 3) jet(layer, x, base - size + 1, size * 1.05, size * 0.11, i * 2.1)
  })
  // Sheds, cranes and lamps between them
  const wood = spread(6, ...mood.brick)
  for (const [x, base, wide] of [[88, 150, 22], [134, 151, 16], [442, 151, 14], [484, 150, 18]] as const) {
    layer.poly([[x, base], [x, base - wide * 0.5], [x + wide * 0.5, base - wide * 0.86], [x + wide, base - wide * 0.5], [x + wide, base]], (px, py) => pick(wood, 0.34 + (py < base - wide * 0.5 ? 0.18 : 0) - ((px - x) / wide) * 0.2))
    for (let px = x + 3; px < x + wide - 3; px += 5) layer.rect(px, base - wide * 0.32, 2, 3, hex(mood.window))
  }
  chimney(layer, 97, 142, 4, 24, wood)
  chimney(layer, 445, 146, 3, 20, wood)
  const lamps = rope(layer, [14, 118], [66, 100], 9, wood[0]!)
  const more = rope(layer, [66, 100], [112, 118], 8, wood[0]!)
  for (const line of [lamps, more]) line.forEach(([x, y], i) => { if (i % 4 === 2) layer.rect(x, y + 1, 2, 2, hex(mood.window)) })
  return layer
}

// Where a line of the picture lies on the ground, seen from standing height
const [EYE, FAR, TALL] = [128, 300, 62]
const groundAt = (x: number, y: number): Point => [((x - W / 2) * TALL) / (y - EYE), (TALL * FAR) / (y - EYE)]
// It comes from under the giant and winds towards whoever looks
const seamAt = (z: number) => 78 + Math.sin(z / 62 + 0.4) * 34 - Math.max(0, 210 - z) * 0.62 + (noise(z / 9, 2, 8) - 0.5) * 12

const SPAN = 27
function lagoon(phase: Phase) {
  const { plates: colours, mist, rim } = MOODS[phase]
  const layer = new Layer(W, H)
  const plates = spread(9, ...colours)
  const cells = facets(SPAN, SPAN * 1.25, 40)
  const [light, void_] = [hex(rim), hex(colours[0]!)]
  // Water's edge in the last phase, the rest is still a crust
  const shoreAt = (x: number) => 232 + Math.sin(x / 47 + 1) * 10 + (noise(x / 13, 4, 6) - 0.5) * 15 - Math.max(0, 200 - x) * 0.09
  const gapOf = (x: number, y: number) => {
    const [wx, wz] = groundAt(x, y)
    const cell = cells(wx + 4000, wz + 4000)
    const off = Math.abs(wx - seamAt(wz))
    const wide = phase === 1 ? 0.045 : 0.07 + noise(wx / 60 + 20, wz / 70, 11) * 0.12
    return { cell, wx, wz, off, open: cell.edge < wide }
  }
  layer.fill(0, HORIZON, W - 1, H - 1, (x, y) => {
    const { cell, wx, wz, off, open } = gapOf(x, y)
    const near = (y - HORIZON) / (H - HORIZON)
    if (phase === 3 && y < shoreAt(x)) {
      // Glass on the move, with the last rafts on it
      const flow = fbm(wx / 46 + 20 + noise(wx / 90, wz / 50, 3) * 2, wz / 34 + 8, 17) + Math.sin(wz / 11 + wx / 70) * 0.06
      const raft = cell.luck > 0.8 && !open && y > HORIZON + 7
      if (raft) return pick(plates, 0.3 + (gapOf(x, y - 1).open ? 0.42 : 0))
      return dither(HOT, 0.98 - Math.max(0, near) * 1.1 - Math.abs(flow - 0.5) * 1.5, x, y, 0.8)
    }
    const width = phase === 1 ? 3.4 + noise(wz / 14, 6, 2) * 3 : 7
    if (phase < 3 && off < width) return off < width * 0.5 ? HOT[5]! : off < width * 0.78 ? HOT[4]! : HOT[2]!
    const close = Math.max(0, 1 - off / (phase === 1 ? 46 : 80))
    if (open) {
      if (phase === 1) return close > 0.25 ? HOT[close > 0.72 ? 2 : close > 0.5 ? 1 : 0]! : void_
      const heat = noise(wx / 40 + 7, wz / 44 + 3, 19) * 0.7 + close * 0.4 - near * 0.12
      return pick(HOT, heat + (0.07 - cell.edge) * 1.4)
    }
    const above = gapOf(x, y - 1).open
    const below = gapOf(x, y + 1).open
    const slope = (cell.luck - 0.5) * 0.36
    const gloss = noise(wx / 9 + 50, wz / 30, 27) > 0.7 ? 0.1 : 0
    const base = pick(plates, 0.36 + slope + gloss - near * 0.1 + (bayer(x, y) - 0.5) * 0.06)
    if (above) return mix(base, phase === 1 && close < 0.25 ? light : HOT[2]!, phase === 1 ? 0.42 : 0.5)
    if (below) return mix(base, phase === 1 && close < 0.25 ? void_ : HOT[0]!, 0.55)
    // Warm light on the plates beside it
    return close > 0.3 ? mix(base, HOT[1]!, (close > 0.72 ? 0.42 : close > 0.5 ? 0.26 : 0.12) * (phase === 1 ? 0.9 : 0.6)) : base
  })
  if (phase === 1) glints(layer, HORIZON + 2, 236, hex('#f6d8d0'), { seed: 5, share: 0.16, amount: 0.34, inside: (x, y) => Math.abs(x - 346) < 40 + (y - HORIZON) * 0.6 && !gapOf(x, y).open })
  haze(hex(mist), (_x, y) => Math.max(0, 0.62 - (y - HORIZON) / 24), true)(layer)
  return layer
}

const [NEAR_W, NEAR_H] = [150, 368]
// Glass floats in their nets, as one hangs them out to dry
function float(layer: Layer, x: number, y: number, r: number, glass: Ramp, net: RGB, light: RGB) {
  layer.ellipse(x, y, r, r, (px, py) => {
    const [dx, dy] = [(px - x) / r, (py - y) / r]
    const far = Math.hypot(dx, dy)
    if (far > 0.88) return net
    if (Math.abs(((dx + dy * 0.4) * 2.6 + 9) % 1) < 0.13 / Math.max(0.4, 1 - far * 0.5) || Math.abs(((dy - dx * 0.4) * 2.6 + 9) % 1) < 0.13) return net
    if (Math.hypot(dx + 0.38, dy + 0.42) < 0.2) return light
    return pick(glass, 0.34 + far * 0.4 + (dy > 0.3 ? 0.2 : 0))
  })
}
function nearSide(left: boolean, phase: Phase) {
  const mood = MOODS[phase]
  const layer = new Layer(NEAR_W, NEAR_H)
  const dark = spread(7, ...mood.hills.slice(0, 3), mood.brick[1]!, mood.brick[2]!)
  const [light, shade] = [hex(mood.rim), hex(mood.hills[0]!)]
  const at = (x: number, y: number): Point => [left ? x : NEAR_W - 1 - x, y]
  // Columns of basalt
  const [xs, tops] = left ? [[-6, 14, 30, 46], [96, 168, 214, 252]] : [[-6, 16, 34], [136, 196, 244]]
  xs.map((x, i) => [x, tops[i]!] as const).reverse().forEach(([x, top], i) => {
    const stone = new Layer(NEAR_W, NEAR_H)
    stone.poly([at(x, NEAR_H + 4), at(x, top + 6), at(x + 7, top), at(x + 19, top + 3), at(x + 23, top + 9), at(x + 23, NEAR_H + 4)], (px, py) => pick(dark, 0.56 - (left ? px - x : NEAR_W - px - x) / 46 + (noise(px / 5, py / 13, i + 4) - 0.5) * 0.22 - (py - top) / 900))
    stone.rim(light, shade, 0.5)
    layer.stamp(stone)
  })
  const things = new Layer(NEAR_W, NEAR_H)
  const wood = spread(5, mood.hills[1]!, mood.brick[1]!, mood.brick[3]!)
  if (left) {
    // A beam from the works, with what is for sale
    things.line([at(-4, 26), at(108, 12)], wood[2]!, 7)
    things.line([at(-4, 58), at(40, 20)], wood[1]!, 5)
    const glass = phase === 1 ? spread(5, '#1c3d5c', '#2f6f7e', '#7cc8b4') : spread(5, '#4d1a34', '#b3402f', '#ffb85a')
    for (const [x, long, r] of [[34, 44, 11], [62, 76, 15], [90, 30, 9]] as const) {
      const [px, top] = at(x, 20)
      things.line([[px, top], [px, top + long]], wood[3]!, 1)
      float(things, px, top + long + r, r, glass, wood[1]!, phase === 1 ? hex('#e6fff4') : HOT[5]!)
    }
  } else {
    // Somebody's pipe, with a vase that nobody finished
    things.line([at(66, 292), at(38, 60)], wood[1]!, 7)
    things.line([at(65, 292), at(37, 60)], wood[3]!, 2)
    const vase = curve([at(38, 62), at(24, 40), at(34, 14), at(62, 2), at(88, 18), at(92, 44), at(78, 60), at(74, 78), at(84, 96), at(70, 100), at(60, 80), at(50, 66)], 8)
    const glass = phase === 1 ? spread(6, '#241a4a', '#45306c', '#8a5f98') : spread(6, '#6a1a2c', '#d4502e', '#ffc25a')
    things.poly(vase, (px, py) => pick(glass, 0.3 + noise(px / 26, py / 20, 5) * 0.5 - (py - 40) / 260))
    things.line(curve([at(38, 48), at(40, 26), at(58, 14)], 8), phase === 1 ? hex('#e8d8ff') : HOT[5]!, 3)
  }
  things.rim(light, shade, 0.45)
  layer.stamp(things)
  const stones = new Layer(NEAR_W, NEAR_H)
  rock(stones, [at(-10, NEAR_H + 4), at(-6, 262), at(22, 252), at(58, 264), at(84, 284), at(100, 320), at(108, NEAR_H + 4)], dark, { seed: left ? 4 : 8, grain: 8 })
  stones.rim(light, shade, 0.5)
  layer.stamp(stones)
  return layer
}

// The lip of its basin, laid over its belly
function basin(phase: Phase) {
  const [w, h] = [320, 44]
  const layer = new Layer(w, h)
  const plates = spread(7, ...MOODS[phase].plates.slice(0, 5))
  const next = random(`basin ${phase}`)
  if (phase === 3) {
    layer.fill(26, 8, w - 26, h - 1, (x, y) => {
      const u = (x - w / 2) / 132
      const low = 12 + Math.sqrt(Math.max(0, 1 - u * u)) * 12
      const off = Math.abs(y - low - Math.sin(x / 9) * 1.4)
      return off < 2 ? HOT[5]! : off < 4 ? HOT[4]! : off < 7 && bayer(x, y) > 0.4 ? HOT[3]! : undefined
    })
    return layer
  }
  for (let i = 0; i < 17; i++) {
    const turn = Math.PI * (0.02 + (i / 16) * 0.96)
    const [x, y] = [w / 2 - Math.cos(turn) * 132, 14 + Math.sin(turn) * 12]
    const [wide, tall, lean] = [11 + next() * 9, 8 + next() * 9, (next() - 0.5) * 8]
    const slab = new Layer(w, h)
    slab.poly([[x - wide, y + 9], [x - wide * 0.7 + lean, y - tall * 0.6], [x + lean, y - tall], [x + wide * 0.8 + lean, y - tall * 0.4], [x + wide, y + 9]], (px, py) => pick(plates, 0.42 + (px < x + lean ? 0.2 : -0.06) - (py - y) / 40 + (noise(px / 3, py / 3, i) - 0.5) * 0.12))
    slab.rim(phase === 1 ? hex('#c08a94') : HOT[2]!, hex('#12091f'), 0.6)
    layer.stamp(slab)
  }
  layer.fill(18, 20, w - 18, h - 1, (x, y) => {
    const u = (x - w / 2) / 142
    const low = 19 + Math.sqrt(Math.max(0, 1 - u * u)) * 13
    return Math.abs(y - low) < (phase === 1 ? 1 : 1.8) + noise(x / 6, 2, 4) ? HOT[phase === 1 ? 2 : 4]! : undefined
  })
  return layer
}

const phases = [1, 2, 3] as const
const each = (name: string, draw: (phase: Phase) => Layer) => phases.map((phase) => [`${name}${phase}`, () => draw(phase)] as const)
export const ARENA_PICTURES: Record<string, () => Layer> = Object.fromEntries([
  ...each('sky', heaven), ...each('moon', moon), ...each('far', works), ...each('ground', lagoon), ...each('basin', basin),
  ...each('near-left', (phase) => nearSide(true, phase)), ...each('near-right', (phase) => nearSide(false, phase)),
])
