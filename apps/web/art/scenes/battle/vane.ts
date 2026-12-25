import { hex } from '../../kit/color.ts'
import { gull, post } from '../kit/built.ts'
import { noise } from '../kit/chance.ts'
import { mix, pick, spread } from '../kit/color.ts'
import { curve, scene, type Layer, type Point } from '../kit/layer.ts'
import { ropeBridge, stack, windmill } from '../kit/landmarks.ts'
import { haze } from '../kit/light.ts'
import { cloud, ground, lumps, pebbles, shadow, sky, streak, tuft, type Ball } from '../kit/nature.ts'
import { VANE as P } from '../palettes.ts'

// Tall iron arrow that Orla reads
export function vanePole(layer: Layer, x: number, base: number, height: number, way: 1 | -1 = 1) {
  post(layer, x - 1, base - height * 0.86, base, P.wood, Math.max(2, Math.round(height / 22)))
  const y = base - height * 0.86
  const at = (u: number, v: number): Point => [x + u * height * way, y + v * height]
  layer.line([at(-0.34, 0), at(0.3, 0)], P.copper[2]!, Math.max(1, height / 26))
  layer.poly([at(0.26, -0.08), at(0.44, 0), at(0.26, 0.08)], P.gold[2]!)
  layer.poly([at(0.26, -0.08), at(0.44, 0), at(0.26, 0)], P.gold[3]!)
  layer.poly([at(-0.44, -0.12), at(-0.24, 0), at(-0.44, 0.12), at(-0.36, 0)], P.copper[3]!)
  // The weathercock
  for (const [mx, my, tx, ty] of [[-0.22, -0.2, -0.23, -0.33], [-0.26, -0.17, -0.33, -0.27], [-0.27, -0.12, -0.38, -0.17]] as const)
    layer.line(curve([at(-0.08, -0.1), at(mx, my), at(tx, ty)], 8), P.copper[tx > -0.3 ? 4 : 3]!, (t) => Math.max(1, height * (0.055 - t * 0.03)))
  layer.poly([at(-0.08, -0.05), at(-0.15, -0.11), at(-0.09, -0.16), at(0.01, -0.14), at(0.06, -0.21), at(0.06, -0.28), at(0.13, -0.29), at(0.15, -0.24), at(0.13, -0.13), at(0.06, -0.05), at(0, -0.03)], P.copper[2]!)
  layer.poly([at(-0.13, -0.11), at(-0.08, -0.15), at(0.02, -0.12), at(-0.02, -0.07)], P.copper[4]!)
  layer.poly([at(0.06, -0.27), at(0.05, -0.35), at(0.09, -0.32), at(0.11, -0.36), at(0.13, -0.31), at(0.16, -0.33), at(0.14, -0.27)], P.gold[1]!)
  layer.poly([at(0.14, -0.28), at(0.21, -0.25), at(0.14, -0.23)], P.gold[3]!)
  layer.line([at(0, -0.04), at(0, 0)], P.copper[1]!, Math.max(1, height / 40))
  if (height > 40) layer.dot(...at(0.11, -0.255), P.ink)
}

export function vane() {
  const { base, add } = scene(480, 270)
  sky(base, 146, spread(14, '#3f62bd', '#6586d3', '#94abe4', '#c2c8ee', '#e9d8ec', '#fde6da'), { x: 110, width: 180, pull: 0.14 })
  const high = [...P.cloud].reverse()
  for (const [x, y, w, t] of [[110, 26, 190, 4], [330, 18, 170, 3], [404, 44, 150, 4], [214, 52, 120, 3], [48, 60, 120, 3]] as const) streak(base, x, y, w, high.slice(0, 3), `s${x}`, t)
  cloud(base, 60, 112, 150, 40, P.cloud, 'a')
  cloud(base, 420, 108, 160, 46, P.cloud, 'b')

  const air = hex('#c9cdee')
  add((layer) => {
    for (const [x, top, w] of [[36, 76, 18], [150, 84, 14], [196, 72, 16], [296, 78, 18], [336, 66, 14], [448, 70, 20]] as const) stack(layer, x, top, w, 130, P.stone, P.turf, x)
    ropeBridge(layer, [204, 74], [288, 80], 7, P.wood, P.wood[1]!, 3)
    windmill(layer, 336, 67, 24, { wall: P.wall, cap: P.copper, wood: P.wood, cloth: P.cloth, window: P.window }, 12)
    vanePole(layer, 196, 72, 18)
  }, haze(air, 0.6))
  // Cloud sea, near banks brighter
  const bank = (y: number, r: number, seed: number): Ball[] => Array.from({ length: 34 }, (_, i) => ({ x: i * 15 - 8 + noise(i, 1, seed) * 10, y: y + (noise(i, 2, seed) - 0.5) * 8, r: r * (0.7 + noise(i, 3, seed) * 0.8), flat: 0.62 }))
  add((layer) => lumps(layer, bank(118, 11, 3), P.cloud, { seed: 5, grain: 3.4 }), haze(air, 0.4))
  add((layer) => {
    stack(layer, 104, 72, 44, 140, P.stone, P.turf, 7)
    stack(layer, 388, 64, 50, 140, P.stone, P.turf, 9)
    windmill(layer, 382, 65, 52, { wall: P.wall, cap: P.copper, wood: P.wood, cloth: P.cloth, window: P.window }, 32)
    vanePole(layer, 96, 73, 34, -1)
    vanePole(layer, 114, 73, 20)
  }, haze(air, 0.3))
  add((layer) => {
    ropeBridge(layer, [126, 74], [214, 62], 13, P.wood, P.wood[1]!, 5)
    ropeBridge(layer, [268, 61], [364, 66], 14, P.wood, P.wood[1]!, 5)
  }, haze(air, 0.16))
  add((layer) => {
    stack(layer, 240, 64, 62, 142, P.stone, P.turf, 23)
    windmill(layer, 242, 65, 60, { wall: P.wall, cap: P.copper, wood: P.wood, cloth: P.cloth, window: P.window }, 20)
    post(layer, 214, 54, 64, P.wood, 2)
    post(layer, 267, 53, 63, P.wood, 2)
  }, haze(air, 0.08))
  add((layer) => lumps(layer, bank(131, 10, 11), P.cloud, { seed: 8, grain: 3 }))

  // Turf on the stack we stand on
  const brink = (x: number) => 136 + ((x - 240) / 240) ** 2 * 7 + (noise(x / 17, 1, 4) - 0.5) * 5
  add((layer) => ground(layer, P.grass, { top: 126, horizon: 104, seed: 52, scale: 1.4, bias: 0.56, edge: 0.34, flat: 0.5 }, (x, y) => y >= brink(x)))
  base.each((color, x, y) => {
    const depth = y - brink(x)
    if (depth < 0) return undefined
    if (depth < 1.4) return P.turf[noise(x / 3, 1, 9) > 0.5 ? 5 : 4]!
    // Wind combs the grass one way
    const row = 90 / (y - 104)
    const comb = noise((x - 240 + y * 0.8) * row * 0.034 + 60, row * 16, 12)
    return y > 142 && comb > 0.82 ? mix(color, P.grass.at(-1)!, 0.5) : comb < 0.16 ? mix(color, P.grass[0]!, 0.45) : undefined
  })
  const aside = (x: number) => Math.abs(x - 240) > 108
  add((layer) => {
    for (let i = 0; i < 52; i++) {
      const [x, y] = [noise(i, 1, 41) * 640 - 80, 150 + noise(i, 2, 41) ** 1.3 * 118]
      if (aside(x)) tuft(layer, x, y, 4 + (y - 140) / 13, P.turf.slice(1), `v${i}`, 4 + (y - 140) / 16)
    }
  })
  add((layer) => {
    for (let i = 0; i < 26; i++) {
      const [x, y] = [noise(i, 1, 57) * 640 - 80, 150 + noise(i, 2, 57) * 112]
      if (aside(x)) layer.sprite(['.w.', 'wow', '.w.'], { w: i % 3 ? hex('#fff6fb') : hex('#f2b6d4'), o: P.gold[2]! }, Math.round(x), Math.round(y))
    }
  })
  pebbles(base, 26, 148, [P.turf[0]!, P.stone[2]!, P.stone[4]!, P.stone[5]!], 'vane', aside)

  // Near frame
  shadow(base, 50, 193, 20, 3.5, P.turf[0]!, 0.4)
  shadow(base, 442, 179, 18, 3.5, P.turf[0]!, 0.4)
  add((layer) => {
    vanePole(layer, 42, 192, 88)
    vanePole(layer, 436, 178, 74, -1)
    for (const [x, y, s] of [[10, 246, 24], [36, 248, 18], [440, 240, 16], [42, 194, 9], [437, 180, 8], [468, 236, 26], [478, 272, 34], [2, 274, 30]] as const) tuft(layer, x, y, s, P.turf, `n${x}`, s * 0.5)
  })
  // Streamers show the wind
  for (const [x, y, w] of [[43, 120, 34], [437, 117, 28]] as const) for (let i = 0; i < w; i++) {
    const wave = Math.sin(i / 5) * (1 + i / 14)
    base.rect(x + i, y + 6 + wave, 1, Math.max(1, 4 - i / 12), pick(P.cloth, 0.7 - Math.cos(i / 5) * 0.3))
  }
  for (const [x, y] of [[290, 34], [304, 28], [316, 36], [160, 44], [172, 40]] as const) gull(base, x, y, hex('#ffffff'), hex('#8a9ad0'))
  return base
}
