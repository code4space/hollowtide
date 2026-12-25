import { hex, type RGB } from '../kit/color.ts'
import { barrel, boat, bunting, chimney, companion, crate, drifter, gull, house, lamp, perched, post, rope, tower, type LampInks, type WindowInks } from './kit/built.ts'
import { fbm, noise } from './kit/chance.ts'
import { dither, mix, pick, spread, tones, type Ramp } from './kit/color.ts'
import { curve, Layer, scene, type Point } from './kit/layer.ts'
import { glints, haze, mirror } from './kit/light.ts'
import { cloud, ground, leaves, lumps, pebbles, ridge, rock, shadow, sky, tuft } from './kit/nature.ts'

const [WIDTH, HEIGHT, HORIZON] = [480, 270, 160]

interface Mood {
  sky: Ramp; glow: { x: number; width: number; pull: number }
  clouds: Ramp; far: Ramp; mist: RGB
  wave: Ramp; foam: Ramp; waveHaze: number
  sea: Ramp; glint: RGB; sand: Ramp; pebble: Ramp
  hill: Ramp; bush: Ramp; stone: Ramp; wood: Ramp
  walls: Ramp[]; tiles: Ramp[]
  windows: WindowInks; dark: WindowInks; lamp: LampInks
  hull: Ramp[]; sail: Ramp; ink: RGB; shade: RGB; light: RGB
}

const MORNING: Mood = {
  sky: spread(13, '#3f93d8', '#5cade6', '#82c6ef', '#aadcf1', '#cfecec', '#f3f2da'),
  glow: { x: 90, width: 170, pull: 0.12 },
  clouds: tones('#a9cbe6', '#c5def0', '#e2eff5', '#f8f8f0', '#fffdf2'),
  far: tones('#93bfdc', '#a5cde2', '#bcdce8'),
  mist: hex('#cfe9ec'),
  wave: spread(9, '#5f9fce', '#78b2d9', '#90c4e0', '#a9d5e6', '#c6e6ea', '#e6f5ee'),
  foam: tones('#c4dff0', '#e0f0f4', '#f7fbf4', '#ffffff'),
  waveHaze: 0.72,
  sea: spread(5, '#a5dbe4', '#6fc2d8', '#45a5cc', '#2f87ba', '#2670a5'),
  glint: hex('#ffffff'),
  sand: spread(6, '#c79a68', '#d9b07c', '#e7c48f', '#f0d3a0', '#f7e1b4', '#fdedc8'),
  pebble: tones('#b08558', '#a99a8c', '#cbbfae', '#efe6d2'),
  hill: spread(6, '#3c7a5e', '#4d9062', '#68a866', '#8bbf6d', '#b2d47c'),
  bush: spread(5, '#235a55', '#2f7657', '#47935a', '#6fb060', '#a6cf70'),
  stone: spread(6, '#6b6486', '#857c98', '#a197a6', '#bcb2b3', '#d6cdc2', '#efe8d6'),
  wood: spread(6, '#4c3247', '#6b4550', '#8d5f58', '#b07e65', '#d0a27b', '#edcb9b'),
  walls: [
    spread(6, '#8c7f9f', '#b3a5b2', '#d4c8c4', '#ece2d2', '#faf3e2', '#fffdf2'), spread(6, '#4a7393', '#5f92ab', '#7fb2bf', '#a3cdd0', '#c6e2dc', '#e4f3ea'),
    spread(6, '#9c4b5c', '#c06262', '#de8069', '#f0a17a', '#fac197', '#ffdfba'), spread(6, '#a87a5c', '#cb9d68', '#e6bf77', '#f5d88d', '#fdeaaa', '#fff6cd'),
  ],
  tiles: [spread(5, '#8a3a4f', '#b04a50', '#d06350', '#e8835a', '#f8ab74'), spread(5, '#2f5478', '#3f6f94', '#5a8fae', '#7fb0c4', '#aed0d6')],
  windows: { frame: hex('#fdf6e4'), pane: hex('#4d7fa6'), bright: hex('#b9e2ee') },
  dark: { frame: hex('#fdf6e4'), pane: hex('#3f668e'), bright: hex('#7fb4d0') },
  lamp: { iron: hex('#3b3552'), glass: hex('#fbe9b0'), core: hex('#fffbe4') },
  hull: [spread(6, '#7d2f45', '#a5434b', '#cb5c50', '#e57e5a', '#f7a574', '#ffcf9d'), spread(6, '#234f70', '#2f6c8d', '#4189a3', '#61a8b5', '#90c8c6', '#c5e5d9')],
  sail: spread(5, '#b9a7a6', '#d9cbbd', '#eee3cf', '#faf3e1', '#fffcf0'),
  ink: hex('#3b2f4d'), shade: hex('#6b5a86'), light: hex('#fff6d8'),
}

const mixPoints = (a: readonly Point[], b: readonly Point[], t: number): Point[] =>
  a.map(([x, y], i) => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t])

// The Held Tide: one wave, stopped forty years ago
function heldWave(layer: Layer, mood: Mood) {
  const face = curve([[160, 161], [206, 157], [240, 146], [264, 128], [274, 109], [267, 97], [252, 99], [240, 111]], 12)
  const back = curve([[492, 161], [446, 143], [412, 116], [376, 86], [334, 65], [286, 65], [252, 84], [240, 111]], 12)
  const flows = Array.from({ length: 19 }, (_, i) => mixPoints(face, back, (i / 18) ** 0.85))
  layer.poly([...face, ...[...back].reverse()], (x, y) => {
    const up = (HORIZON - y) / 96
    const hollow = Math.max(0, 1 - Math.hypot((x - 280) * 0.8, y - 122) / 34)
    const thin = Math.max(0, 1 - Math.abs(Math.hypot(x - 300, (y - 122) * 1.05) - 44) / 17) * Math.max(0, Math.min(1, (128 - y) / 24))
    return dither(mood.wave, 0.24 + up * 0.36 - hollow * 0.4 + thin * 0.42 - Math.max(0, x - 340) / 620, x, y)
  })
  flows.slice(1, -1).forEach((flow, i) => {
    const bright = i % 4 === 1
    const part = flow.slice(6 + ((i * 5) % 4) * 6, flow.length - 3 - (i % 3) * 4)
    layer.line(part, (x, y) => (layer.has(x, y) && noise(x / 12, y / 12, i) > 0.38 ? mix(layer.color(x, y), mood.wave[bright ? 7 : 1]!, bright ? 0.4 : 0.34) : undefined), bright ? 1 : 1.6)
  })
  // Lace along the crest, spray that never fell
  const crest = back.slice(30)
  lumps(layer, crest.map(([x, y], i) => {
    const swell = Math.sin(((i + 4) / (crest.length + 4)) * Math.PI) ** 0.8
    return { x: x + 1, y: y + 1.5 + noise(i / 2, 3, 4) * 2.5 * swell, r: 0.8 + swell * (1.2 + noise(i / 3, 1, 4) * 4.2) }
  }), mood.foam, { seed: 12, grain: 2.4, rough: 0.35, lean: 0.1 })
  for (const [index, reach] of [[14, 12], [20, 22], [26, 15], [31, 27], [37, 14], [42, 20], [47, 11]] as const) {
    const [x, y] = crest[index] ?? crest.at(-1)!
    const drift = index > 28 ? 0.9 : 0.25
    layer.line(curve([[x, y + 3], [x + reach * drift * 0.3, y + 3 + reach * 0.5], [x + reach * drift, y + 3 + reach]], 6), (px, py) => (layer.has(px, py) ? mix(layer.color(px, py), mood.foam[2]!, 0.75) : undefined), (t) => 2.4 - t * 1.6)
  }
  for (const [x, y, r] of [[238, 114, 1.8], [242, 109, 2.2], [234, 109, 1.1], [231, 116, 1.1], [240, 120, 1.2], [226, 111, 0.6], [235, 122, 0.6], [246, 105, 2], [243, 116, 1], [229, 104, 0.6], [237, 99, 1.1], [242, 92, 0.6], [248, 86, 1], [222, 119, 0.6], [240, 127, 0.6], [231, 126, 0.6]] as const)
    layer.ellipse(x, y, r, r, mood.foam[r > 1.5 ? 3 : r > 0.8 ? 2 : 1]!)
}

const inPool = (x: number, y: number) => {
  const near = (y - 176) / 94
  if (near < 0) return true
  const depth = 60 / (y - 138)
  const field = fbm(((x - 210) * depth) / 34 + 20, depth * 9 + 6, 41)
  // A channel winds out to sea
  const channel = 1 - Math.abs(x - (236 + Math.sin(near * 4.2 + 0.4) * 34 * (0.4 + near))) / (26 + near * 26)
  return field + Math.max(-0.35, channel * 0.3) > 0.66
}

// The sea fills the cove again
const shoreAt = (x: number) => 213 + 50 / (1 + Math.exp((x - 172) / 9)) + (noise(x / 13, 3, 27) - 0.5) * 7
const atHighTide = (x: number, y: number) => y < shoreAt(x)

function surf(layer: Layer, mood: Mood) {
  for (let x = 0; x < WIDTH; x++) {
    const edge = Math.round(shoreAt(x))
    layer.rect(x, edge - 2, 1, 2, mood.foam[3]!)
    layer.rect(x, edge, 1, 3, mood.sand[1]!)
    if (noise(x / 9, 8, 27) > 0.4) layer.rect(x, edge - 7 - Math.round(noise(x / 15, 4, 27) * 3), 1, 1, mood.foam[1]!)
  }
}

const wake = (layer: Layer, mood: Mood, x: number, y: number, width: number) => {
  for (let dx = -width; dx <= width; dx++) if (noise(dx / 5, y, 28) > 0.3) layer.rect(x + dx, y + Math.round(noise(dx / 7, y, 29) * 2), 1, 1, mood.foam[2]!)
}

const HOUSES = [
  // Upper street
  { x: 30, base: 119, width: 25, height: 16, wall: 1, tile: 0 }, { x: 0, base: 123, width: 27, height: 22, wall: 3, tile: 1 }, { x: 58, base: 132, width: 22, height: 15, wall: 2, tile: 1, flip: true },
  // Middle street
  { x: 78, base: 154, width: 28, height: 18, wall: 0, tile: 0 }, { x: 44, base: 151, width: 30, height: 21, wall: 1, tile: 1, flip: true }, { x: 8, base: 152, width: 32, height: 24, wall: 2, tile: 0 },
  // Quay
  { x: 108, base: 187, width: 36, height: 22, wall: 3, tile: 0, door: true }, { x: 66, base: 187, width: 38, height: 31, wall: 2, tile: 1, storeys: 2, door: true, flip: true },
  { x: 26, base: 187, width: 36, height: 27, wall: 0, tile: 0, storeys: 2, door: true }, { x: -12, base: 187, width: 34, height: 34, wall: 1, tile: 1, storeys: 2 },
]

function town(layer: Layer, mood: Mood) {
  ridge(layer, [[0, 96], [30, 98], [62, 112], [92, 132], [116, 152], [138, 172], [150, 190]], 190, mood.hill, { seed: 8, grain: 7, tall: 0.8, rough: 0.22 })
  leaves(layer, [{ x: 20, y: 97, r: 8 }, { x: 58, y: 111, r: 7 }, { x: 88, y: 130, r: 8 }, { x: 116, y: 155, r: 9 }, { x: 134, y: 170, r: 6 }, { x: 5, y: 128, r: 7 }], mood.bush, 'hill')
  HOUSES.forEach(({ wall, tile, door, ...look }, i) => {
    if (i === 3 || i === 6) leaves(layer, i === 3 ? [{ x: 40, y: 134, r: 7 }, { x: 70, y: 138, r: 6 }] : [{ x: 42, y: 163, r: 8 }, { x: 106, y: 166, r: 8 }, { x: 74, y: 160, r: 5 }], mood.bush, `gap${i}`)
    chimney(layer, look.x + look.width * (look.flip ? 0.25 : 0.7), look.base - look.height - 5, 4, 8, mood.walls[2]!)
    house(layer, { ...look, walls: mood.walls[wall]!, tiles: mood.tiles[tile]!, windows: mood.windows, dark: mood.dark, seed: `house${i}`, ...(door && { door: mood.tiles[(tile + 1) % 2]![2]! }) })
  })
}

function quay(layer: Layer, mood: Mood) {
  // Stone face with weed left by the old water line
  rock(layer, [[-4, 187], [152, 187], [156, 193], [153, 208], [-4, 216]], mood.stone, { seed: 21, grain: 8, tall: 0.55, cap: 0.12, rough: 0.2, crack: 0.13 })
  layer.fill(0, 200, 156, 216, (x, y) => (layer.has(x, y) && noise(x / 7, 1, 5) * 9 + 197 < y ? mix(layer.color(x, y), mood.bush[1]!, 0.45) : undefined))
  layer.rect(0, 186, 154, 2, mood.stone.at(-1)!)
  for (let step = 0; step < 6; step++) layer.rect(150 + step * 5, 189 + step * 4, 9, 20 - step * 3, (_x, y) => mood.stone[y < 191 + step * 4 ? 5 : 2]!)
}

function pier(layer: Layer, mood: Mood) {
  for (const [x, top, bottom] of [[338, 199, 226], [366, 199, 230], [398, 199, 236], [432, 199, 240], [466, 199, 246]] as const) {
    post(layer, x, top, bottom, mood.wood, 4)
    shadow(layer, x + 8, bottom, 9, 2, mood.shade, 0.5)
  }
  for (const [ax, bx] of [[340, 368], [400, 434]] as const) layer.line([[ax, 222], [bx, 203]], mood.wood[1]!, 2)
  layer.poly([[324, 192], [480, 186], [480, 193], [324, 197]], (x, y) => pick(mood.wood, 0.84 - (Math.floor((x + y) / 6) % 2) * 0.12 - ((x + y) % 6 === 0 ? 0.25 : 0)))
  layer.poly([[324, 197], [480, 193], [480, 199], [324, 201]], (x) => mood.wood[x % 19 === 0 ? 0 : 1]!)
}

function harbour(mood: Mood, tideIsBack = false) {
  const { base, add } = scene(WIDTH, HEIGHT)
  sky(base, HORIZON, mood.sky, mood.glow)
  cloud(base, 400, 108, 150, 46, mood.clouds, 'big')
  cloud(base, 214, 126, 96, 22, mood.clouds, 'mid')
  cloud(base, 116, 60, 90, 24, mood.clouds, 'high')
  cloud(base, 300, 48, 62, 14, mood.clouds, 'small')
  if (!tideIsBack) add((layer) => heldWave(layer, mood), (layer) => {
    haze(mood.mist, (_x, y) => mood.waveHaze * Math.max(0.8, ((y - 60) / 100) ** 1.4), true)(layer)
  })
  add((layer) => {
    ridge(layer, [[176, 160], [184, 156], [196, 153], [206, 156], [216, 160]], 161, mood.far, { seed: 2, grain: 3 })
    for (const [x, y] of [[262, 161], [292, 162], [330, 161]] as const) {
      layer.rect(x, y - 1, 5, 1, mood.far[0]!)
      layer.rect(x + 2, y - 5, 1, 4, mood.far[0]!)
      layer.rect(x + 3, y - 4, 1, 3, mood.foam[1]!)
    }
    // Surf where the wave meets the sea
    if (!tideIsBack) for (let x = 214; x < 480; x++) if (noise(x / 7, 2, 19) > 0.36) layer.rect(x, 158 + Math.round(noise(x / 11, 5, 19)), 2, 1, mood.foam[noise(x / 5, 7, 19) > 0.55 ? 1 : 0]!)
    tower(layer, 197, 156, 37, mood.far, hex('#f7fbf0'))
  })

  // Water first, then the bed it left behind
  const wet = tideIsBack ? atHighTide : inPool
  mirror(base, HORIZON, HEIGHT - 1, { deep: mood.sea, seed: 5, amount: 0.42, wobble: 0.8 })
  glints(base, HORIZON, HEIGHT - 1, mood.glint, { seed: 6, share: 0.12, amount: 0.34 })
  const bed = new Layer(WIDTH, HEIGHT)
  ground(bed, mood.sand, { top: 177, horizon: 138, seed: 14, scale: 1.5, stretch: 1.1, bias: 0.52, edge: 0.3, flat: 0.8 }, (x, y) => !wet(x, y))
  // Ripple marks and a lit bank along each pool
  bed.each((color, x, y) => {
    const depth = 60 / (y - 138)
    const wave = Math.sin(depth * 46 + noise(x / 30, y / 14, 3) * 7)
    if (!bed.has(x, y + 1) && y < HEIGHT - 1) return mix(color, mood.shade, 0.4)
    if (!bed.has(x, y - 1)) return mix(color, mood.light, 0.45)
    return wave > 0.9 && y < 226 && noise(x / 40, y / 12, 8) > 0.6 ? mix(color, mood.sand[0]!, 0.22) : undefined
  })
  base.stamp(bed)
  if (tideIsBack) add((layer) => surf(layer, mood))
  pebbles(base, 90, 184, mood.pebble, 'bed', (x, y) => !wet(Math.round(x), Math.round(y)))

  add((layer) => town(layer, mood))
  add((layer) => quay(layer, mood))
  if (!tideIsBack) shadow(base, 84, 214, 92, 4, mood.shade, 0.4)
  add((layer) => {
    pier(layer, mood)
    chimney(layer, 446, 124, 6, 12, mood.walls[2]!)
    house(layer, { x: 414, base: 189, width: 72, height: 42, front: 0.5, roof: 0.62, flip: true, walls: mood.walls[1]!, tiles: mood.tiles[0]!, windows: mood.windows, dark: mood.dark, seed: 'boathouse', storeys: 2, gap: 13, pane: 6, door: mood.tiles[1]![2]! })
        for (const x of [346, 398]) lamp(layer, x, x === 346 ? 193 : 191, 30, mood.lamp, -6)
    crate(layer, 380, 191, 9, mood.wood)
    crate(layer, 387, 190, 7, mood.wood)
    barrel(layer, 371, 192, 7, 9, mood.wood, mood.stone[4]!)
  })
  add((layer) => {
    for (const x of [148, 104, 62, 22]) lamp(layer, x, 187, x === 148 ? 28 : 26, mood.lamp)
    barrel(layer, 128, 188, 7, 9, mood.wood, mood.stone[4]!)
    crate(layer, 136, 188, 8, mood.wood)
  })

  // Stranded, until the tide returns
  add((layer) => {
    shadow(base, 388, 250, 46, 6, mood.shade)
    boat(layer, { x: 384, y: 249, length: 74, turn: -9, hull: mood.hull[0]!, trim: mood.sail[3]!, inside: mood.wood[1]!, mast: 74, sail: mood.sail, stripe: mood.sail[3]!, flip: true })
  })
  add((layer) => {
    if (tideIsBack) wake(layer, mood, 226, 192, 24)
    else shadow(base, 188, 231, 24, 3.5, mood.shade)
    boat(layer, { x: tideIsBack ? 226 : 186, y: tideIsBack ? 191 : 230, length: 38, turn: tideIsBack ? -2 : 8, hull: mood.hull[1]!, trim: mood.sail[3]!, inside: mood.wood[1]!, stripe: mood.sail[2]! })
  })
  add((layer) => {
    if (tideIsBack) wake(layer, mood, 72, 246, 40)
    else shadow(base, 74, 246, 38, 5, mood.shade)
    boat(layer, { x: 70, y: 246, length: 62, turn: tideIsBack ? 1 : 7, hull: mood.hull[1]!, trim: mood.sail[3]!, inside: mood.wood[1]!, mast: 58, cabin: mood.walls[0]!, window: mood.windows.pane, stripe: mood.sail[3]! })
  })

  add((layer) => {
    const coat = tones('#2f4f78', '#3f6d96', '#5b92b4')
    drifter(layer, 329, 193, { coat, hair: hex('#5a3548'), skin: hex('#f2bd94'), scarf: hex('#e85d55'), leg: mood.ink })
    companion(layer, 342, 194, tones('#1f5d92', '#2f82b5', '#57abd2'), tones('#c14f52', '#ee7a66', '#ffb08d'))
  })


  add((layer) => {
    const flags = [mood.hull[0]!.slice(2, 5), mood.walls[3]!.slice(2, 5), mood.hull[1]!.slice(2, 5), mood.sail.slice(1)]
    bunting(layer, [146, 158], [66, 152], 12, mood.ink, flags, 5, 8)
    bunting(layer, [66, 152], [-4, 146], 12, mood.ink, flags, 5, 8)
    bunting(layer, [346, 164], [416, 152], 12, mood.ink, flags, 5, 8)
  })

  // Near frame
  add((layer) => {
    post(layer, 452, 214, 270, mood.wood, 10)
    rope(layer, [452, 224], [404, 272], 14, mood.sail[1]!, 2)
    for (const y of [222, 225, 228]) layer.rect(451, y, 12, 2, mood.sail[y === 225 ? 2 : 1]!)
    perched(layer, 454, 214, mood.sail.at(-1)!, mood.stone[2]!)
    crate(layer, -4, 274, 26, mood.wood)
    barrel(layer, 24, 273, 18, 26, mood.wood, mood.stone[3]!)
    tuft(layer, 48, 270, 15, mood.bush, 'n1', 3)
    tuft(layer, 438, 271, 17, mood.bush, 'n2', -3)
    tuft(layer, 474, 271, 22, mood.bush, 'n3', -4)
  }, (layer) => layer.rim(mood.light, mood.ink, 0.25))
  for (const [x, y] of [[236, 78], [248, 72], [262, 80], [150, 96]] as const) gull(base, x, y, hex('#ffffff'), hex('#7fa6c4'))

  return base
}

export const harbor = () => harbour(MORNING)
export const harborTide = () => harbour(MORNING, true)
