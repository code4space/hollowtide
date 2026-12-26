import { hex } from '../../kit/color.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones } from '../../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { glow, haze } from '../../scenes/kit/light.ts'
import { ground, pebbles, rock, shadow, tuft } from '../../scenes/kit/nature.ts'
import { gather, plane, ray, shine, type Painting } from '../kit.ts'

// Under the islands: the rope ends here, and somebody breathes
const WATER = spread(12, '#070a24', '#0c1640', '#12295e', '#17477c', '#1f7490', '#46aaa2', '#a4e8c8')
const ROCK = spread(8, '#0f1130', '#191c46', '#28295f', '#3c3a75', '#565089', '#7b6b9c')
const SAND = spread(8, '#15163c', '#232453', '#37366d', '#524b82', '#756790', '#a08d9e')
const WEED = spread(5, '#0c2a3c', '#144a50', '#257260', '#58ae7c')
const NIGHT = hex('#060820')
const BRASS = spread(5, '#3c2434', '#8a5a2c', '#d9a044', '#ffe49a')

// Where the light still gets in
const HOLE = { x: 176, y: -6 }

// Its lid is down. Mostly
function sleeperFar(layer: Layer, x: number, y: number, size: number, open: number) {
  layer.ellipse(x, y, size, size * 0.62, (px, py) => pick(WATER, 0.05 + noise(px / 7, py / 4, 3) * 0.06))
  layer.line(curve([[x - size, y + 1], [x - size * 0.7, y - size * 0.5], [x, y - size * 0.68], [x + size * 0.7, y - size * 0.5], [x + size, y + 1]], 6), ROCK[4]!)
  for (const side of [-1, 1]) {
    const [ex, ey] = [x + side * size * 0.3, y + size * 0.1]
    if (open) layer.ellipse(ex, ey, size * 0.14, size * 0.07 * open, hex('#ffc24a'))
    else layer.line([[ex - size * 0.16, ey - 1], [ex, ey + 1], [ex + size * 0.16, ey - 1]], ROCK[5]!)
  }
}

function sideWall(layer: Layer, side: 1 | -1, reach: number, seed: number) {
  const edge = (y: number) => reach + (noise(2, y / 26, seed) - 0.5) * 30 + (noise(5, y / 8, seed) - 0.5) * 9 + Math.max(0, y - 140) * 0.22 + Math.max(0, 40 - y) * 0.5
  const across = (x: number) => (side === 1 ? x : 319 - x)
  layer.fill(0, 0, 319, 180, (x, y) => {
    const inside = edge(y) - across(x)
    if (inside < 0) return undefined
    const slab = fbm((across(x) + y * 0.5) / 19, (y - across(x) * 0.3) / 13, seed)
    const above = fbm((across(x) + (y - 3) * 0.5) / 19, (y - 3 - across(x) * 0.3) / 13, seed)
    return pick(ROCK, 0.42 - Math.min(0.26, inside / 190) + (slab - above) * 1.9 + (slab - 0.5) * 0.5 + (inside < 2 ? 0.3 : 0) - (y / 180) * 0.12 + (bayer(x, y) - 0.5) * 0.06)
  })
  const next = random(`under the islands ${seed}`)
  for (let i = 0; i < 9; i++) {
    const y = 26 + next() * 120
    const x = edge(y) - 3 - next() * 16
    const light = [hex('#7ff0dc'), hex('#ffb7d0'), hex('#ffe27a')][i % 3]!
    for (let n = 0; n < 3; n++) layer.dot(side === 1 ? x + next() * 7 : 319 - x - next() * 7, y + next() * 6, light)
  }
}

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, 176, (x, y) => {
      const reach = Math.max(0, 1 - Math.hypot((x - HOLE.x) / 150, (y - HOLE.y) / 170))
      return dither(WATER, 0.1 + reach ** 1.25 * 0.84 + (noise(x / 40, y / 16, 7) - 0.5) * 0.12, x, y)
    })
    plane(layer, (far) => {
      const line = (x: number) => 126 + Math.sin(x / 38 + 1) * 9 + (noise(x / 13, 2, 4) - 0.5) * 16
      far.fill(0, 100, 319, 176, (x, y) => (y > line(x) ? pick(ROCK, 0.42 - (y - line(x)) / 150 + (fbm(x / 13, y / 8, 9) - 0.5) * 0.7) : undefined))
      sleeperFar(far, 108, 146, 21, 0)
      sleeperFar(far, 224, 142, 17, 1)
    }, haze(WATER[5]!, 0.34))
    // A bell on its way down, so small from here
    layer.line([[HOLE.x + 34, 0], [HOLE.x + 34, 52]], mix(WATER[8]!, NIGHT, 0.4))
    glow(layer, HOLE.x + 34, 60, 20, hex('#ffc861'), { strength: 0.42, rings: 4 })
    layer.poly([[HOLE.x + 31, 52], [HOLE.x + 37, 52], [HOLE.x + 40, 64], [HOLE.x + 28, 64]], (x) => BRASS[x < HOLE.x + 33 ? 3 : x < HOLE.x + 37 ? 2 : 1]!)
    layer.rect(HOLE.x + 27, 64, 14, 2, BRASS[2]!)
    layer.ellipse(HOLE.x + 34, 59, 2, 2, hex('#fff3c4'))
  },
  mid(layer) {
    plane(layer, (near) => {
      sideWall(near, 1, 46, 11)
      sideWall(near, -1, 40, 23)
    }, (near) => near.rim(hex('#6fc8d0'), NIGHT, 0.34))
    // What went down before you
    plane(layer, (near) => {
      near.poly(curve([[52, 172], [58, 156], [78, 150], [104, 154], [118, 170]], 6), (x, y) => pick(ROCK, 0.5 - (y - 150) / 60 + ((x + y) % 9 === 0 ? -0.3 : 0)))
      for (const x of [66, 80, 94]) near.line(curve([[x, 170], [x + 3, 146], [x + 12, 134]], 6), ROCK[5]!, 2)
    }, haze(WATER[4]!, 0.28))
  },
  ground(layer) {
    const edge = (x: number) => 163 + (noise(x / 12, 2, 6) - 0.5) * 5
    const inside = (x: number, y: number) => y >= edge(x)
    ground(layer, SAND, { top: 158, horizon: 128, seed: 31, scale: 1.4, bias: 0.46, edge: 0.2, flat: 0.8 }, inside)
    pebbles(layer, 34, 170, tones('#23214e', '#4c467c', '#8a7a9c'), 'under the islands', inside)
    for (const [x, y, size] of [[64, 190, 12], [92, 212, 9], [246, 194, 13], [270, 214, 10], [38, 214, 14]] as const) tuft(layer, x, y, size, WEED, `w${x}`)
    shadow(layer, 160, 200, 62, 9, NIGHT, 0.46)
    shine(layer, hex('#5fc4c0'), { rx: 96, ry: 20, amount: 0.3, seed: 8 })
    gather(NIGHT, { sides: 0.66, foot: 0.6, from: 78 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 202], [14, 194], [34, 206], [52, 226], [60, 240]], ROCK.slice(0, 6), { seed: 15, grain: 9 })
      rock(near, [[258, 240], [270, 220], [290, 204], [312, 196], [324, 202], [324, 240]], ROCK.slice(0, 6), { seed: 21, grain: 9 })
      for (const [x, y, size] of [[20, 204, 20], [40, 220, 15], [288, 212, 19], [308, 204, 23]] as const) tuft(near, x, y, size, WEED, `f${x}`)
      // The roof, from below
      const roof: Point[] = [[-4, -4], [-4, 30], [12, 22], [20, 46], [30, 18], [46, 12], [54, 26], [64, 6], [92, -4]]
      rock(near, roof, ROCK.slice(0, 5), { seed: 5, grain: 8 })
      rock(near, roof.map(([x, y]): Point => [322 - x * 0.86, y * 0.9]), ROCK.slice(0, 5), { seed: 6, grain: 8 })
    }, (near) => near.rim(hex('#6fc8d0'), NIGHT, 0.3), gather(NIGHT, { sides: 0.3, foot: 0.66, from: 96 }))
  },
  light(layer) {
    for (const [x, w] of [[136, 12], [168, 20], [206, 10]] as const) ray(layer, [HOLE.x + (x - HOLE.x) * 0.3, 0], [x, 200], [w * 0.4, w * 1.8], hex('#8fe6d8'), { power: 0.17, seed: x })
  },
}
