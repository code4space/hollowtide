import { hex } from '../../kit/color.ts'
import { boat, post } from '../../scenes/kit/built.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones } from '../../scenes/kit/color.ts'
import { bell, bellTower } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer } from '../../scenes/kit/layer.ts'
import { glints, haze } from '../../scenes/kit/light.ts'
import { cloud, ground, pebbles, ridge, rock, shadow, sky, streak } from '../../scenes/kit/nature.ts'
import { DRYBELL } from '../../scenes/palettes.ts'
import { blades, gather, halo, heldWave, inStill, plane, ray, shine, still, type Painting } from '../kit.ts'

// The Glass Tidepools, early, before anyone is up
const LINE = 124
const SEA = spread(8, '#d9f0da', '#8fd6cf', '#4fb3c4', '#2f8fb4', '#22719c', '#1c5a86')
const SAND = spread(8, '#7d6a78', '#a08a86', '#c3a992', '#dcc49f', '#efdcb4', '#fbefcf')
const POOL = spread(6, '#1c5a7c', '#2b83a0', '#4fb1bc', '#8fdccf', '#d8f6dd')
const ROCK = spread(7, '#22304f', '#33466a', '#4c6484', '#6f889c', '#9db3b4', '#d5ddcb')
const CORAL = spread(5, '#8a2f4f', '#c94f5e', '#f07a68', '#ffab86', '#ffdcb8')
const WEED = spread(5, '#15454a', '#1f6a5c', '#3a9467', '#7cc074', '#cde79a')
const MIST = hex('#c9ecdf')

const POOLS = [
  { x: 238, y: 209, rx: 54, ry: 12, seed: 4 }, { x: 62, y: 183, rx: 38, ry: 7, seed: 9 }, { x: 214, y: 163, rx: 24, ry: 3.6, seed: 12 }, { x: 122, y: 157, rx: 17, ry: 2.4, seed: 15 },
].map((pool) => ({ ...pool, water: POOL, rim: SAND, sheen: hex('#f2fff0') }))
const dry = (x: number, y: number) => !POOLS.some((pool) => inStill(pool, x, y))
const shore = (x: number) => 145 + Math.sin(x / 31) * 2.4 + (noise(x / 14, 2, 6) - 0.5) * 5 + ((x - 160) / 160) ** 2 * 3

function star(layer: Layer, x: number, y: number, r: number, turn: number) {
  for (let arm = 0; arm < 5; arm++) {
    const angle = turn + (arm / 5) * Math.PI * 2
    layer.line([[x, y], [x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.6]], pick(CORAL, 0.75 - Math.sin(angle) * 0.25), (t) => 2.6 - t * 1.4)
  }
  layer.dot(x - 1, y - 1, CORAL[4]!)
}

function coral(layer: Layer, x: number, y: number, size: number, seed: number) {
  const grow = (px: number, py: number, angle: number, long: number, thick: number) => {
    const [ex, ey] = [px + Math.cos(angle) * long, py + Math.sin(angle) * long]
    layer.line([[px + 1, py], [ex + 1, ey]], CORAL[0]!, thick + 1)
    layer.line([[px, py], [ex, ey]], CORAL[2]!, thick)
    layer.line([[px - thick * 0.3, py], [ex - thick * 0.3, ey]], CORAL[3]!, Math.max(1, thick * 0.4))
    if (long < size * 0.16) return layer.dot(ex, ey - 1, CORAL[4]!)
    for (const side of [-1, 1]) grow(ex, ey, angle + side * (0.36 + noise(long, side + 5, seed) * 0.3), long * 0.68, thick * 0.74)
  }
  grow(x, y, -Math.PI / 2, size * 0.42, size * 0.13)
}

export const painting: Painting = {
  back(layer) {
    sky(layer, LINE, spread(13, '#3f93c8', '#64b4d8', '#95d2dd', '#c6e8da', '#f4f0cf', '#ffe6b8'), { x: 90, width: 90, pull: 0.16 })
    for (const [x, y, w, t] of [[60, 34, 130, 3], [236, 22, 120, 3], [150, 62, 90, 2]] as const) streak(layer, x, y, w, tones('#ffffff', '#f4fbf0', '#d9f0ea'), `t${x}`, t)
    plane(layer, (far) => cloud(far, 252, 104, 128, 40, tones('#a9d3dc', '#c9e6e2', '#e8f5ea', '#fffdf0'), 'tide'), haze(MIST, 0.12))
    plane(layer, (far) => cloud(far, 28, 112, 96, 22, tones('#b4d9dc', '#d3ebe4', '#f2f8ec'), 'low'), haze(MIST, 0.2))
    plane(layer, (far) => heldWave(far, 196, LINE + 1, 0.36, SEA.slice(1), hex('#fffdf0')), haze(MIST, 0.34))
    plane(layer, (far) => {
      ridge(far, [[30, LINE + 1], [52, 116], [76, 111], [104, 113], [132, LINE + 1]], LINE + 1, spread(5, '#4f7d74', '#74a078', '#a8c285', '#dcd9a2'), { seed: 3, grain: 4 })
      bellTower(far, 84, 114, 66, DRYBELL.tower)
    }, haze(MIST, 0.24))
    layer.fill(0, LINE + 1, 319, 160, (x, y) => {
      const near = (y - LINE) / 34
      return dither(SEA, near * 0.62 + (noise(x / (12 + near * 30), y / 1.6, 7) - 0.5) * 0.34, x, y)
    })
    // The tower and the cloud lie on the water
    layer.fill(74, LINE + 2, 96, 150, (x, y) => (noise(x / 5, y / 1.3, 3) > 0.36 && Math.abs(x - 85) < 8 - (y - LINE) / 7 ? mix(layer.color(x, y), hex('#fbe9c9'), 0.4) : undefined))
    glints(layer, LINE + 1, 158, hex('#fffef0'), { seed: 6, share: 0.2, amount: 0.7 })
  },
  mid(layer) {
    // An old pier with a bell for the small ones
    const wood = DRYBELL.wood
    for (const [x, top, foot, w] of [[8, 119, 158, 5], [36, 121, 153, 4], [60, 122, 149, 4], [82, 123, 146, 3], [100, 124, 143, 3]] as const) {
      post(layer, x, top, foot, wood, w)
      layer.rect(x - 1, foot - 7, w + 2, 6, (px, py) => (noise(px / 2, py / 2, 5) > 0.45 ? WEED[1]! : undefined))
      for (let y = foot; y < foot + 7; y++) if (y % 3 !== 0) layer.rect(x + ((y * 5) % 3) - 1, y, w, 1, mix(wood[1]!, SEA[4]!, 0.6))
    }
    layer.poly([[-2, 117], [112, 121], [112, 126], [-2, 126]], (x, y) => pick(wood, (y > 122 + (x / 110) * 1.5 ? 0.2 : 0.8) - (Math.floor(x * (1 + x / 200)) % 9 === 0 ? 0.3 : 0) + (noise(x / 3, y, 4) - 0.5) * 0.2))
    post(layer, 97, 82, 122, wood, 4)
    layer.rect(84, 84, 20, 3, wood[4]!)
    layer.rect(84, 86, 20, 1, wood[1]!)
    layer.line([[98, 96], [90, 87]], wood[2]!, 2)
    bell(layer, 87, 89, 12, DRYBELL.tower.bronze)
    layer.line(curve([[87, 103], [85, 110], [88, 119]], 6), hex('#f0d9a8'))
    boat(layer, { x: 254, y: 146, length: 58, hull: spread(6, '#4a2436', '#7a3340', '#b34c48', '#dd7355', '#f6a878'), trim: hex('#fff3d2'), inside: hex('#3a2036'), turn: -2 })
    layer.fill(222, 146, 288, 153, (x, y) => (noise(x / 7, y, 8) > 0.42 && Math.abs(x - 254) < 30 - (y - 146) * 3 ? mix(hex('#7a3340'), SEA[4]!, 0.45) : undefined))
    layer.rim(hex('#fff2cf'), hex('#2a4a72'), 0.4)
  },
  ground(layer) {
    ground(layer, SAND.slice(1), { top: 140, horizon: 112, seed: 23, scale: 1.1, bias: 0.58, edge: 0.2, flat: 0.55 }, (x, y) => y >= shore(x))
    layer.each((color, x, y) => {
      const deep = y - shore(x)
      if (deep < 1.2) return hex('#fffef0')
      if (deep < 3) return mix(SEA[1]!, color, 0.4)
      // Wet sand keeps some of the sky
      const wet = Math.max(0, 1 - deep / 26) + (noise(x / 24, y / 4, 31) - 0.5) * 0.5
      return wet > 0.2 ? mix(color, hex('#8fcfd0'), Math.round(Math.min(0.6, wet * 0.7) * 8) / 8) : undefined
    })
    for (const pool of POOLS) still(layer, pool)
    pebbles(layer, 46, 152, [SAND[0]!, ROCK[3]!, ROCK[4]!, SAND[7]!], 'tide', (x, y) => dry(x, y) && Math.abs(x - 160) > 34)
    // Flat stone, worn by a great many small feet
    shadow(layer, 163, 201, 52, 10, SAND[0]!, 0.6)
    layer.ellipse(160, 199, 50, 9.5, (x, y) => pick(ROCK, 0.24 + (noise(x / 4, y / 2, 2) - 0.5) * 0.2))
    layer.ellipse(160, 196, 50, 9.5, (x, y) => pick(ROCK, 0.72 - (x - 160) / 190 + (noise(x / 9, y / 3, 12) - 0.5) * 0.34 - (y - 196) / 50))
    star(layer, 100, 214, 6, 0.4)
    star(layer, 201, 184, 4, 1.1)
    shine(layer, hex('#fffbe0'), { rx: 74, ry: 17, amount: 0.34, seed: 8 })
    gather(hex('#2f5a86'), { sides: 0.42, foot: 0.3, from: 92 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 176], [12, 162], [30, 170], [44, 192], [60, 212], [74, 240]], ROCK.slice(0, 6), { seed: 7, grain: 9, cap: 0.13, rough: 0.3 })
      coral(near, 33, 176, 34, 3)
      coral(near, 14, 168, 24, 8)
      rock(near, [[262, 240], [270, 222], [288, 208], [306, 198], [324, 192], [324, 240]], ROCK.slice(0, 6), { seed: 15, grain: 8, cap: 0.14, rough: 0.3 })
    }, (near) => near.rim(hex('#fff0c9'), hex('#141f3c'), 0.36), gather(hex('#17284e'), { sides: 0.4, foot: 0.62, from: 96 }))
    blades(layer, 300, 208, { count: 9, tall: 30, wide: 20, ramp: WEED, seed: 3, lean: -5, thick: 2 })
    blades(layer, 60, 240, { count: 11, tall: 26, wide: 30, ramp: WEED.slice(0, 4), seed: 6, lean: 4, thick: 2.2 })
    for (let i = 0; i < 26; i++) {
      const [x, y] = [noise(i, 3, 2) * 60 - 4, 186 + noise(i, 8, 2) * 50]
      if (layer.has(Math.round(x), Math.round(y)) && bayer(i, 1) > 0.2) layer.sprite(['.w.', 'wkw'], { w: hex('#c9d2cc'), k: ROCK[0]! }, Math.round(x), Math.round(y))
    }
  },
  light(layer) {
    for (const [x, w] of [[96, 13], [142, 7]] as const) ray(layer, [x - 30, -30], [x + 76, 216], [w * 0.7, w * 2.2], hex('#fff0b8'), { power: 0.2, seed: x })
    halo(layer, 238, 206, 40, hex('#7fe0d0'), { power: 0.2, flat: 0.3 })
  },
}
