import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread } from '../../scenes/kit/color.ts'
import { bell, moonDial } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { flagstones, lumps, rock, shadow, stars } from '../../scenes/kit/nature.ts'
import { STILLWATER as S } from '../../scenes/palettes.ts'
import { gather, plane, ray, shine, still, type Painting } from '../kit.ts'

// Five stones in front of the Held Tide, one for each Warden
const WALL = spread(12, '#081238', '#0c2350', '#123f6e', '#1a6488', '#2f9098', '#6cc4ac', '#d2f4d0')
const STONE = spread(8, '#191a44', '#2b2f60', '#444a7c', '#666e98', '#959ebb', '#d3d8dc')
const FLOOR = spread(8, '#12183e', '#1d2856', '#2e3f70', '#455c88', '#6a86a2', '#a3bfc4')
const BRASS = S.brass
const WATER = spread(6, '#0c1c4a', '#174374', '#2b7c94', '#6cc4b4', '#dcf8d8')
const NIGHT = hex('#080c2c')

const crest = (x: number) => 26 + Math.sin(x / 44 + 0.6) * 7 + Math.sin(x / 17) * 2.4
function whale(layer: Layer, x: number, y: number, long: number) {
  const at = (u: number, v: number): Point => [x + u * long, y + v * long]
  layer.poly(curve([at(-0.5, 0.02), at(-0.36, -0.12), at(-0.06, -0.15), at(0.24, -0.05), at(0.42, -0.02), at(0.5, -0.12), at(0.58, -0.13), at(0.52, 0.01), at(0.58, 0.1), at(0.48, 0.08), at(0.4, 0.03), at(0.14, 0.07), at(-0.2, 0.12), at(-0.44, 0.09)], 6), WALL[2]!)
  layer.poly([at(-0.16, 0.08), at(-0.02, 0.24), at(0.04, 0.08)], WALL[2]!)
  layer.line([at(-0.46, 0.05), at(-0.28, 0.04)], WALL[4]!)
}

// Each stone carries the light its Warden keeps
function warden(layer: Layer, x: number, base: number, size: number, kind: number) {
  const w = size * 0.2
  rock(layer, [[x - w, base], [x - w * 1.06, base - size * 0.6], [x - w * 0.6, base - size * 0.94], [x + w * 0.2, base - size], [x + w * 0.94, base - size * 0.84], [x + w * 1.1, base]], STONE, { seed: kind * 3 + 2, grain: Math.max(4, size / 11), tall: 1.7, cap: 0.08, rough: 0.26 })
  const [cx, cy, r] = [x, base - size * 0.6, Math.max(4, size * 0.115)]
  layer.ellipse(cx, cy, r + 2, r + 2, BRASS[1]!)
  layer.ellipse(cx, cy, r + 1, r + 1, BRASS[3]!)
  layer.ellipse(cx, cy, r, r, NIGHT)
  const color = hex(['#ffd37a', '#9ff08a', '#ff9a4c', '#9fe6f0', '#8ab4ff'][kind]!)
  layer.ellipse(cx, cy, r * 0.62, r * 0.62, color)
  layer.ellipse(cx - r * 0.16, cy - r * 0.18, r * 0.28, r * 0.28, hex('#ffffff'))
}

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, 60, (x, y) => dither(spread(8, '#080a28', '#121a4a', '#253a74'), y / 60, x, y))
    stars(layer, 40, 90, [hex('#4a5f9c'), hex('#a9c4dc'), hex('#ffffff')], 'held')
    layer.fill(0, 10, 319, 160, (x, y) => {
      const deep = (y - crest(x)) / 128
      if (deep < 0) return undefined
      // Folds of water that would like to fall
      const fold = noise((x + Math.sin(y / 26) * 7) / 11, y / 90, 6) * 0.62 + noise(x / 4, y / 34, 9) * 0.24
      const lamp = Math.max(0, 1 - Math.hypot((x - 168) / 96, (y - 74) / 66)) * 0.3
      return dither(WALL, 0.72 - deep * 0.6 + (fold - 0.42) * 0.7 + lamp, x, y)
    })
    plane(layer, (deep) => {
      whale(deep, 108, 78, 74)
      deep.poly([[222, 74], [262, 66], [292, 74], [280, 88], [236, 90]], WALL[2]!)
      deep.line([[252, 68], [246, 38]], WALL[2]!, 2)
      deep.line([[246, 40], [274, 68]], WALL[2]!)
      deep.line([[234, 48], [260, 44]], WALL[2]!)
      for (let i = 0; i < 9; i++) deep.sprite(['f.ff', '.fff', 'f.ff'], { f: WALL[3]! }, 164 + (i % 3) * 9 + i, 50 + Math.floor(i / 3) * 7)
    }, haze(WALL[5]!, 0.3))
    lumps(layer, Array.from({ length: 74 }, (_, i) => {
      const x = i * 4.5 - 4
      return { x, y: crest(x) + noise(i, 2, 5) * 4, r: 2.4 + noise(i / 2, 7, 5) * 5 }
    }), S.foam, { seed: 4, grain: 2.6, rough: 0.3 })
    for (const [x, long] of [[22, 40], [70, 26], [136, 48], [190, 30], [214, 54], [286, 44], [308, 28]] as const) layer.line(curve([[x, crest(x) + 5], [x + 2, crest(x) + long * 0.5], [x + 5, crest(x) + long]], 8), (px, py) => mix(layer.color(px, py), S.foam[2]!, 0.55), (t) => 2.6 - t * 1.8)
  },
  mid(layer) {
    // Where the wall meets the floor
    layer.fill(0, 150, 319, 164, (x, y) => {
      const spray = noise(x / 7, y / 3, 3) + (y - 150) / 22
      return spray > 0.62 ? mix(S.foam[1]!, WALL[6]!, bayer(x, y) * 0.5 + 0.2) : undefined
    })
    plane(layer, (near) => {
      warden(near, 34, 166, 84, 0)
      warden(near, 286, 166, 84, 4)
      warden(near, 84, 162, 66, 1)
      warden(near, 236, 162, 66, 3)
    }, (near) => near.rim(hex('#a9e6d4'), NIGHT, 0.4))
  },
  ground(layer) {
    // The dial that counts tides stands behind whoever stands here
    const edge = (x: number) => 161 + (noise(x / 9, 2, 6) - 0.5) * 2
    flagstones(layer, FLOOR.slice(0, 7), { top: 154, horizon: 122, seed: 27, scale: 1.6, bias: 0.5, edge: 0.3, flat: 0.7 }, (x, y) => y >= edge(x))
    layer.each((color, x, y) => {
      const deep = y - edge(x)
      if (deep < 1.2) return S.foam[2]!
      // Wet floor, the wall shines in it
      const wet = noise(x / 24, y / 5, 8) - deep / 160
      return wet > 0.5 ? mix(color, WALL[7]!, 0.4) : wet > 0.42 ? mix(color, WALL[5]!, 0.3) : undefined
    })
    for (const pool of [{ x: 70, y: 214, rx: 34, ry: 6, seed: 5 }, { x: 252, y: 206, rx: 40, ry: 7, seed: 9 }]) still(layer, { ...pool, water: WATER, rim: FLOOR, sheen: hex('#e6fff0') })
    for (const [rx, ry, ink] of [[66, 15.4, BRASS[2]!], [63, 14.6, FLOOR[2]!], [60, 13.8, BRASS[3]!], [58, 13.2, null]] as const) layer.ellipse(160, 197, rx, ry, (x, y) => ink ?? pick(FLOOR, 0.66 - (x - 160) / 260 + (noise(x / 8, y / 3, 3) - 0.5) * 0.2))
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2
      layer.ellipse(160 + Math.cos(angle) * 48, 197 + Math.sin(angle) * 10.8, 5, 2, BRASS[4]!)
      layer.ellipse(160 + Math.cos(angle) * 48, 197 + Math.sin(angle) * 10.8, 3, 1.2, NIGHT)
    }
    shadow(layer, 160, 200, 46, 8, NIGHT, 0.4)
    shine(layer, hex('#9fe6d0'), { rx: 78, ry: 18, amount: 0.36, seed: 4 })
    gather(NIGHT, { sides: 0.6, foot: 0.56, from: 84 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 206], [18, 198], [40, 210], [58, 240]], STONE.slice(0, 6), { seed: 12, grain: 9 })
      moonDial(near, 16, 186, 24, BRASS, hex('#1a2258'), hex('#ffe9a4'))
      rock(near, [[254, 240], [268, 216], [292, 206], [324, 204], [324, 240]], STONE.slice(0, 6), { seed: 17, grain: 9 })
      near.line([[304, 142], [304, 210]], BRASS[1]!, 5)
      near.line([[303, 142], [303, 210]], BRASS[3]!, 1)
      near.line([[284, 144], [324, 140]], BRASS[2]!, 4)
      bell(near, 288, 150, 28, S.brass)
    }, (near) => near.rim(hex('#a9e6d4'), NIGHT, 0.34), gather(NIGHT, { sides: 0.3, foot: 0.7, from: 96 }))
  },
  light(layer) {
    for (const [x, w] of [[130, 14], [190, 20], [244, 9]] as const) ray(layer, [x + 10, 18], [x - 16, 214], [w * 0.5, w * 1.7], hex('#8fe6c8'), { power: 0.16, seed: x })
  },
}
