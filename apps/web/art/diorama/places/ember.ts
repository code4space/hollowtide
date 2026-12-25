import { hex } from '../../kit/color.ts'
import { crate } from '../../scenes/kit/built.ts'
import { facets, noise } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread } from '../../scenes/kit/color.ts'
import { bottleKiln, shards, smokestack } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { flagstones, lumps, pebbles, ridge, rock, shadow, sky } from '../../scenes/kit/nature.ts'
import { KILN as K } from '../../scenes/palettes.ts'
import { gather, halo, plane, shine, type Painting } from '../kit.ts'

// Furnace Row after the last shift, with the glass still running
const LINE = 126
const FIRE = hex('#ff8a3a')
const GOLD = hex('#ffd06a')
const DUSK = hex('#8c2f45')
const NIGHT = hex('#1c0f26')

function plume(layer: Layer, x: number, y: number, tall: number, drift: number, size: number, seed: number) {
  const puffs = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    return { x: x + drift * t ** 1.5 + (noise(i, 1, seed) - 0.5) * size * t, y: y - tall * t, r: size * (0.32 + t * 0.9) * (0.8 + noise(i, 4, seed) * 0.4) }
  })
  lumps(layer, puffs, K.smoke, { seed, grain: 4, rough: 0.28, lean: -0.5 })
}

// Molten glass on its way to the lagoon
const RUN = curve([[92, 158], [118, 166], [150, 170], [196, 168], [246, 172], [322, 186]], 16)
const runAt = (x: number) => {
  const next = RUN.findIndex(([px]) => px >= x)
  if (next < 1) return x < 92 ? null : RUN.at(-1)![1]
  const [[ax, ay], [bx, by]] = [RUN[next - 1]!, RUN[next]!]
  return ay + ((x - ax) / (bx - ax || 1)) * (by - ay)
}
const wide = (x: number) => 2.4 + (x - 90) / 62 + (noise(x / 17, 1, 3) - 0.5) * 1.6

function run(layer: Layer) {
  layer.fill(90, 150, 319, 210, (x, y) => {
    const middle = runAt(x)
    if (middle === null) return undefined
    const [off, w] = [(y - middle), wide(x)]
    if (Math.abs(off) > w + 3) return undefined
    if (Math.abs(off) > w) {
      const joint = Math.floor(x / 9) * 9 === x
      return off < 0 ? (joint ? K.brick[0]! : K.brick[2]!) : pick(K.brick, joint ? 0.3 : 0.98 - (off - w) * 0.16)
    }
    const flow = noise(x / 13 - y * 0.4, y / 1.7, 9)
    return pick(K.fire, 0.98 - Math.abs(off / w) * 0.4 - (flow > 0.66 ? 0.3 : 0))
  })
}

function tongs(layer: Layer, at: (u: number, v: number) => Point) {
  layer.line([at(0, 0), at(0.3, -44)], K.iron, 3)
  layer.line([at(0, 0), at(0.3, -44)], hex('#7a5560'))
  layer.line([at(7, 0), at(5, -42)], K.iron, 3)
  layer.line([at(6, 0), at(4, -42)], hex('#c07858'))
}

export const painting: Painting = {
  back(layer) {
    sky(layer, LINE, spread(14, '#1a0f2c', '#331539', '#5e1d42', '#9c3140', '#dd5b38', '#ffa04a'), { x: 214, width: 90, pull: 0.3 })
    for (const [x, base, w, h] of [[24, 124, 6, 40], [150, 124, 5, 34], [196, 124, 7, 52], [300, 124, 6, 44]] as const) {
      plane(layer, (far) => plume(far, x + 3, base - h - 1, 72, 40 - (x % 3) * 16, 11, x), haze(hex('#7a2743'), 0.35))
      plane(layer, (far) => smokestack(far, x, base, w, h, K.brick.slice(0, 5), K.iron), haze(hex('#8f2f40'), 0.42))
    }
    plane(layer, (far) => {
      ridge(far, [[-4, 126], [30, 117], [66, 114], [110, 119], [152, 121], [200, 116], [262, 119], [324, 126]], 126, K.brick.slice(0, 4), { seed: 5, grain: 4 })
      for (const [x, size] of [[44, 22], [170, 18], [226, 24], [282, 20]] as const) bottleKiln(far, x, 124, size, K.brick.slice(0, 5), K.fire, K.iron)
    }, haze(hex('#7c2840'), 0.3))
    layer.fill(0, LINE, 319, 160, (x, y) => {
      const near = (y - LINE) / 30
      const lit = Math.exp(-(((x - 214) / 86) ** 2)) * 0.45
      const swell = noise(x / (10 + near * 26), y / 1.5, 6)
      return dither(spread(7, '#4a1638', '#8a2540', '#cc4436', '#ff8a3c', '#ffd07a'), 0.34 + lit - near * 0.3 + (swell - 0.5) * 0.5, x, y)
    })
  },
  mid(layer) {
    plane(layer, (far) => plume(far, 250, 82, 90, -44, 15, 21), haze(DUSK, 0.2))
    bottleKiln(layer, 250, 152, 74, K.brick, K.fire, K.iron)
    plane(layer, (near) => plume(near, 80, 28, 60, 40, 20, 8))
    bottleKiln(layer, 80, 164, 138, K.brick, K.fire, K.iron)
    // Bright on the side of the sky, dark where night comes in
    layer.each((color, x, y) => (x < 60 && y > 26 ? mix(color, NIGHT, Math.min(0.5, (60 - x) / 60)) : undefined))
    for (const [x, y, size] of [[122, 159, 13], [134, 160, 9]] as const) crate(layer, x, y, size, K.wood)
    for (const [x, h, tint] of [[196, 9, 2], [203, 12, 3], [209, 8, 4], [216, 11, 2]] as const) {
      const glass = tint === 4 ? K.rose : K.glass
      layer.rect(x, 152 - h, 5, h, (px) => pick(glass, 0.85 - (px - x) * 0.13))
      layer.rect(x + 1, 152 - h - 3, 3, 3, glass[2]!)
      layer.rect(x + 1, 152 - h, 1, h - 2, glass.at(-1)!)
    }
    layer.rect(190, 152, 34, 2, K.wood[4]!)
    layer.rect(190, 154, 34, 1, K.wood[1]!)
    for (const x of [192, 220]) layer.rect(x, 154, 2, 5, K.wood[1]!)
  },
  ground(layer) {
    const shore = (x: number) => 150 + (noise(x / 16, 2, 4) - 0.5) * 4 + ((x - 160) / 160) ** 2 * 3
    flagstones(layer, spread(8, '#2c1830', '#45263a', '#5f3844', '#7b4c4e', '#99665a', '#b98468'), { top: 142, horizon: 112, seed: 14, scale: 1.25, bias: 0.46, edge: 0.3, flat: 0.8 }, (x, y) => y >= shore(x))
    layer.each((_, x, y) => (y - shore(x) < 1.2 ? GOLD : undefined))
    // Heat lives under the floor
    const cells = facets(34, 13, 8)
    layer.each((color, x, y) => {
      if (y < 186 || Math.hypot((x - 160) / 62, (y - 197) / 15) < 1) return undefined
      const { edge, luck } = cells(x + noise(x / 7, y / 7, 2) * 5, y)
      if (edge < 0.035 && luck > 0.34) return pick(K.fire, 0.45 + luck * 0.4)
      return edge < 0.1 && luck > 0.34 ? mix(color, FIRE, 0.36) : undefined
    })
    run(layer)
    // Everything near the channel is lit by it
    layer.each((color, x, y) => {
      const middle = runAt(x)
      if (middle === null || Math.abs(y - middle) < wide(x) + 3) return undefined
      const reach = 1 - Math.abs(y - middle) / (30 + x / 12)
      return reach > 0 ? mix(color, FIRE, (Math.floor(reach * 5 + bayer(x, y) * 0.5) / 5) * 0.42) : undefined
    })
    shine(layer, GOLD, { x: 82, y: 170, rx: 52, ry: 14, amount: 0.7, seed: 3, steps: 4 })
    pebbles(layer, 34, 156, [K.rock[0]!, K.rock[2]!, K.rock[4]!, K.brick[5]!], 'ember', (x, y) => Math.abs(x - 160) > 44 && Math.abs(y - (runAt(x) ?? 0)) > 8)
    shadow(layer, 162, 200, 46, 9, NIGHT, 0.4)
    shine(layer, hex('#ffb873'), { rx: 60, ry: 14, amount: 0.34, seed: 9 })
    gather(NIGHT, { sides: 0.6, foot: 0.62, from: 84 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      near.rect(-2, 176, 40, 66, (x, y) => {
        const row = Math.floor((y - 176) / 7)
        const seam = (y - 176) % 7 === 0 || (x + (row % 2) * 7) % 14 === 0
        return pick(K.brick, 0.42 + x / 120 - (seam ? 0.3 : 0) + (noise(Math.floor((x + (row % 2) * 7) / 14), row, 3) - 0.5) * 0.3)
      })
      near.rect(-2, 172, 43, 5, (x, y) => pick(K.brick, 0.9 - (y - 172) * 0.12 - (x % 14 === 0 ? 0.3 : 0)))
      tongs(near, (u, v) => [20 + u, 172 + v])
      rock(near, [[24, 240], [30, 222], [44, 212], [58, 218], [70, 240]], K.rock, { seed: 4, grain: 7 })
      rock(near, [[250, 240], [262, 220], [282, 210], [302, 214], [324, 206], [324, 240]], K.rock, { seed: 12, grain: 8 })
      shards(near, 296, 214, 34, K.glass, 'big', 8)
      shards(near, 268, 224, 17, K.rose, 'small', 6)
    }, (near) => near.rim(hex('#ffac5e'), hex('#140a1e'), 0.55), gather(NIGHT, { sides: 0.36, foot: 0.7, from: 92 }))
  },
  light(layer) {
    halo(layer, 190, 170, 70, hex('#ff6a20'), { power: 0.24, flat: 0.3 })
  },
}
