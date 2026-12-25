import { hex } from '../../kit/color.ts'
import { gull, post } from '../../scenes/kit/built.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix, spread } from '../../scenes/kit/color.ts'
import { ropeBridge, stack, windmill } from '../../scenes/kit/landmarks.ts'
import type { Layer } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { vanePole } from '../../scenes/battle/vane.ts'
import { cloud, ground, lumps, pebbles, rock, shadow, sky, streak, type Ball } from '../../scenes/kit/nature.ts'
import { VANE as V } from '../../scenes/palettes.ts'
import { blades, gather, halo, plane, shine, type Painting } from '../kit.ts'

// The Kite Field, high above the clouds
const AIR = hex('#cfe6f4')
const TURF = spread(9, '#1f6670', '#2f8480', '#4fa58a', '#7fc394', '#b3dc9d', '#e2efb0', '#fbf9cf')
const GRASS = spread(7, '#1c5a68', '#2f8078', '#58aa86', '#97cf92', '#d8ecab', '#fdfbd6')
const SHADE = hex('#1c4a6c')

const bank = (y: number, r: number, seed: number): Ball[] => Array.from({ length: 30 }, (_, i) => ({ x: i * 12 - 8 + noise(i, 1, seed) * 9, y: y + (noise(i, 2, seed) - 0.5) * 9, r: r * (0.7 + noise(i, 3, seed) * 0.8), flat: 0.62 }))
const brink = (x: number) => 150 - Math.exp(-(((x - 60) / 70) ** 2)) * 12 + ((x - 160) / 160) ** 2 * 4 + (noise(x / 15, 1, 4) - 0.5) * 4

function comb(layer: Layer) {
  layer.each((color, x, y) => {
    const deep = y - brink(x)
    if (deep < 1.6) return TURF[noise(x / 3, 1, 9) > 0.5 ? 8 : 7]!
    // Wind lays the grass down in long waves
    const row = 90 / (y - 112)
    const wave = noise((x + y * 1.4) * row * 0.03 + 60, row * 11, 12)
    if (wave > 0.68) return mix(color, TURF[8]!, wave > 0.8 ? 0.5 : 0.24)
    return wave < 0.24 ? mix(color, TURF[1]!, 0.32) : undefined
  })
}

export const painting: Painting = {
  back(layer) {
    sky(layer, 156, spread(14, '#2f7fc8', '#53a3dc', '#86c6e8', '#bce2ee', '#e6f2ea', '#fff2d8'), { x: 70, width: 110, pull: 0.14 })
    const high = ['#ffffff', '#f2fafa', '#d3e9f2'].map(hex)
    for (const [x, y, w, t] of [[250, 24, 150, 4], [80, 14, 130, 3], [190, 50, 90, 2], [30, 56, 80, 2]] as const) streak(layer, x, y, w, high, `g${x}`, t)
    const puff = spread(5, '#9cc6e4', '#c3e0ee', '#e6f3f2', '#fffdf4', '#ffffff')
    plane(layer, (far) => cloud(far, 70, 118, 150, 56, puff, 'one'))
    plane(layer, (far) => cloud(far, 262, 126, 130, 40, puff, 'two'), haze(AIR, 0.14))
    plane(layer, (far) => {
      for (const [x, top, w] of [[20, 96, 14], [112, 92, 12], [158, 98, 10], [206, 88, 13], [300, 94, 16]] as const) stack(far, x, top, w, 150, V.stone, V.turf, x)
      ropeBridge(far, [118, 94], [200, 90], 6, V.wood, V.wood[1]!, 3)
    }, haze(AIR, 0.56))
    plane(layer, (far) => lumps(far, bank(140, 11, 3), puff, { seed: 5, grain: 3.4 }), haze(AIR, 0.24))
  },
  mid(layer) {
    plane(layer, (far) => {
      stack(far, 240, 80, 46, 170, V.stone, V.turf, 23)
      windmill(far, 243, 82, 66, { wall: V.wall, cap: V.copper, wood: V.wood, cloth: V.cloth, window: V.window }, 24)
      ropeBridge(far, [262, 82], [330, 74], 9, V.wood, V.wood[1]!, 5)
      post(far, 262, 72, 82, V.wood, 2)
    }, haze(AIR, 0.1))
    vanePole(layer, 72, 150, 60)
    plane(layer, (near) => lumps(near, bank(158, 11, 11), spread(5, '#8fbcdc', '#bfdfec', '#ecf6f2', '#ffffff'), { seed: 8, grain: 3 }))
  },
  ground(layer) {
    ground(layer, TURF.slice(1), { top: 134, horizon: 112, seed: 52, scale: 1.2, bias: 0.54, edge: 0.3, flat: 0.5 }, (x, y) => y >= brink(x))
    comb(layer)
    pebbles(layer, 18, 158, [TURF[0]!, V.stone[2]!, V.stone[4]!, V.stone[6]!], 'kite', (x) => Math.abs(x - 160) > 46)
    for (let i = 0; i < 38; i++) {
      const [x, y] = [noise(i, 1, 57) * 440 - 60, 158 + noise(i, 2, 57) * 78]
      if (Math.hypot((x - 160) / 44, (y - 196) / 13) > 1) layer.sprite(['.w.', 'wow', '.w.'], { w: i % 3 ? hex('#fffdf4') : hex('#ffc4d6'), o: hex('#ffc94f') }, Math.round(x), Math.round(y))
    }
    for (let i = 0; i < 46; i++) {
      const [x, y] = [noise(i, 1, 41) * 440 - 60, 156 + noise(i, 2, 41) ** 1.2 * 82]
      if (Math.hypot((x - 160) / 50, (y - 196) / 13) > 1) blades(layer, x, y, { count: 5, tall: 4 + (y - 146) / 7, wide: 6 + (y - 146) / 12, ramp: GRASS.slice(1), seed: i, lean: 3 + (y - 146) / 9, thick: 1.2 })
    }
    shadow(layer, 163, 199, 34, 6, TURF[0]!, 0.24)
    shine(layer, hex('#fffbd0'), { rx: 78, ry: 18, amount: 0.34, seed: 4 })
    gather(SHADE, { sides: 0.36, foot: 0.4, from: 92 })(layer)
  },
  front(layer) {
    plane(layer, (near) => rock(near, [[258, 240], [264, 220], [280, 208], [302, 206], [324, 212], [324, 240]], V.stone, { seed: 9, grain: 8 }), (near) => near.rim(hex('#ffffff'), hex('#2f3266'), 0.3))
    blades(layer, 24, 240, { count: 30, tall: 44, wide: 66, ramp: GRASS, seed: 1, lean: 18, thick: 2.4 })
    blades(layer, 300, 240, { count: 26, tall: 34, wide: 60, ramp: GRASS, seed: 2, lean: 15, thick: 2.4 })
    gather(SHADE, { sides: 0.2, foot: 0.62, from: 100 })(layer)
    for (const [x, y] of [[22, 40], [36, 34]] as const) gull(layer, x, y, hex('#ffffff'), hex('#7fa8cc'))
  },
  light(layer) {
    halo(layer, 70, 40, 90, hex('#fff2c0'), { power: 0.2 })
  },
}
