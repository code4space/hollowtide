import { hex } from '../../kit/color.ts'
import { barrel, crate, post } from '../kit/built.ts'
import { spread, tones, type Ramp } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { bottleKiln, shards, smokestack, turned } from '../kit/landmarks.ts'
import { lumps, rock } from '../kit/nature.ts'
import { KILN as P } from '../palettes.ts'
import { net, patches, scatter, tiled, type MapArt } from './kit.ts'

function bottle(layer: Layer, x: number, y: number, size: number, glass: Ramp) {
  turned(layer, x, y, size, { ramp: glass, half: (v) => size * (v < 0.55 ? 0.27 : v < 0.7 ? 0.27 - (v - 0.55) * 1.15 : v > 0.92 ? 0.13 : 0.095) })
  layer.rect(x - size * 0.15, y - size * 0.46, 1, size * 0.3, glass.at(-1)!)
}

export const kiln: MapArt = {
  palette: { sea: '#c2453c', foam: '#ffb867', sand: '#c98f68', ground: '#80564f', path: '#f0c08a', ink: '#1f1026' },
  sea: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(3, 6)) layer.rect(left + x, top + y, 4 + (i % 3) * 2, 1, hex(i % 2 ? '#f08a48' : '#e0623f'))
  }, net(patches(spread(4, '#ad3a3a', '#c2453c', '#d4553d'), 5), 14, hex('#ff9a4a'), { cell: 16, width: 0.1, amount: 0.36, gap: 0.34 })),
  ground: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(8, 7)) {
      if (i % 4 === 1) layer.sprite(['.g', 'gG'], { g: hex('#a8d9c2'), G: hex('#4a9a90') }, left + x, top + y)
      else layer.sprite(['aa.', 'aab', '.bb'], { a: hex('#9a6d5f'), b: hex('#6a444a') }, left + x, top + y)
    }
  }, net(patches(spread(4, '#784f4b', '#80564f', '#895e54'), 4), 21, hex('#5f3d45'), { cell: 24, width: 0.05, amount: 0.45, gap: 0.35 })),
  props: [
    { name: 'bottlekiln', draw: (layer, x, y) => bottleKiln(layer, x, y, 58, P.brick, P.fire, P.iron) },
    { name: 'smallkiln', draw: (layer, x, y) => bottleKiln(layer, x, y, 38, P.brick, P.fire, P.iron) },
    { name: 'smokestack', draw: (layer, x, y) => {
      smokestack(layer, x - 4, y, 9, 40, P.brick, P.rock[1]!)
      layer.rect(x - 8, y - 6, 17, 6, (_px, py) => P.brick[py % 3 ? 3 : 1]!)
      lumps(layer, [{ x: x + 1, y: y - 44, r: 3 }, { x: x + 4, y: y - 49, r: 4.4 }, { x: x + 9, y: y - 54, r: 5.4 }], P.smoke, { seed: 3, grain: 3 })
    } },
    { name: 'glassheap', draw: (layer, x, y) => shards(layer, x, y - 2, 27, P.glass, 'mapA', 8) },
    { name: 'roseglass', draw: (layer, x, y) => {
      shards(layer, x + 5, y - 2, 20, P.rose, 'mapB', 7)
      shards(layer, x - 9, y - 1, 11, P.rose, 'mapC', 5)
    } },
    { name: 'bottles', draw: (layer, x, y) => {
      layer.rect(x - 17, y - 9, 35, 9, (px, py) => P.wood[(px - x + 17) % 9 === 0 ? 0 : py === y - 9 ? 5 : 3]!)
      bottle(layer, x - 11, y - 9, 18, P.glass)
      bottle(layer, x, y - 9, 22, P.rose)
      bottle(layer, x + 11, y - 9, 16, spread(6, '#8a4a2c', '#f0a848', '#fff3c4'))
    } },
    { name: 'basalt', draw: (layer, x, y) => {
      for (const [dx, h, w] of [[8, 30, 9], [-8, 24, 9], [0, 36, 9], [14, 18, 8], [-14, 14, 8], [5, 13, 9]] as const) {
        layer.rect(x + dx - w / 2, y - h, w, h, (px) => P.rock[px < x + dx - w / 6 ? 4 : px < x + dx + w / 5 ? 2 : 1]!)
        layer.poly([[x + dx - w / 2, y - h], [x + dx - w / 5, y - h - 3], [x + dx + w / 3, y - h - 3], [x + dx + w / 2, y - h], [x + dx + w / 6, y - h + 2], [x + dx - w / 4, y - h + 2]], P.rock[5]!)
      }
    } },
    { name: 'emberpool', shade: 0, draw: (layer, x, y) => {
      rock(layer, curve([[x - 19, y - 5], [x - 13, y - 13], [x + 2, y - 15], [x + 15, y - 12], [x + 19, y - 5], [x + 8, y], [x - 10, y], [x - 19, y - 5]], 6), P.rock, { seed: 5, grain: 5, cap: 0.4 })
      layer.ellipse(x, y - 8, 13, 5, P.rock[0]!)
      layer.ellipse(x, y - 7.4, 12, 4.2, P.fire[1]!)
      layer.ellipse(x - 1, y - 7.4, 8.6, 2.8, P.fire[2]!)
      layer.ellipse(x - 2, y - 7.6, 4.6, 1.5, P.fire[4]!)
      for (const [dx, dy, i] of [[-6, -17, 3], [3, -22, 2], [8, -16, 3], [-1, -19, 4]] as const) layer.rect(x + dx, y + dy, 2, 2, P.fire[i]!)
    } },
    { name: 'workyard', draw: (layer, x, y) => {
      post(layer, x - 18, y - 26, y, P.wood, 3)
      post(layer, x + 15, y - 26, y, P.wood, 3)
      layer.poly([[x - 23, y - 23], [x - 16, y - 32], [x + 20, y - 32], [x + 23, y - 23]], (px, py) => tones('#8c3040', '#cf5a48', '#f39a63')[(px + (py > y - 28 ? 0 : 1)) % 8 < 4 ? 2 : 1]!)
      crate(layer, x - 13, y, 13, P.wood)
      crate(layer, x - 9, y - 13, 9, P.wood)
      barrel(layer, x + 3, y, 11, 14, P.wood, P.rock[4]!)
    } },
    { name: 'blowpipes', draw: (layer, x, y) => {
      turned(layer, x, y, 12, { ramp: P.brick, half: (v) => 9 - v * 2 })
      layer.ellipse(x, y - 12, 6.4, 2, P.rock[0]!)
      for (const [dx, h, glass] of [[-7, 31, P.glass], [1, 36, P.rose], [8, 28, spread(4, '#b8622c', '#ffc868', '#fff3c4')]] as const) {
        layer.line([[x + dx * 0.4, y - 12], [x + dx, y - h + 5]], P.rock[4]!, 1.6)
        turned(layer, x + dx, y - h + 7, 9, { ramp: glass, half: (v) => Math.sqrt(Math.max(0.04, 1 - (v * 2 - 1) ** 2)) * 4.2 })
      }
    } },
  ],
}
