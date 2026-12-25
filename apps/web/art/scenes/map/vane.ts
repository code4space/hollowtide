import { hex } from '../../kit/color.ts'
import { post } from '../kit/built.ts'
import { mix, pick, spread } from '../kit/color.ts'
import { curve, type Point } from '../kit/layer.ts'
import { ropeBridge, stack, windmill } from '../kit/landmarks.ts'
import { cloud, leaves, rock, tuft } from '../kit/nature.ts'
import { VANE as P } from '../palettes.ts'
import { vanePole } from '../battle/vane.ts'
import { patches, scatter, tiled, type MapArt } from './kit.ts'

const MILL = { wall: P.wall, cap: P.copper, wood: P.wood, cloth: P.cloth, window: P.window }

export const vane: MapArt = {
  palette: { sea: '#bcc6ec', foam: '#fdf8f6', sand: '#a3a4ca', ground: '#a5d0a6', path: '#7a5a78', ink: '#2f3266' },
  sea: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(6, 5)) {
      const w = 8 + (i % 3) * 4
      layer.rect(left + x, top + y, w, 1, hex('#e9ebf8'))
      layer.rect(left + x + 2, top + y - 1, w - 5, 1, hex('#e9ebf8'))
      layer.rect(left + x + 3, top + y + 1, w - 3, 1, hex('#aab6e2'))
    }
  }, patches(spread(4, '#b2bde7', '#bcc6ec', '#c8d1f1'), 8, { grain: 16 })),
  ground: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(9, 9)) {
      if (i % 4 === 2) layer.sprite(['.w.', 'wow', '.w.'], { w: hex('#fdf3f6'), o: hex('#e9b45a') }, left + x, top + y)
      else layer.sprite(['..aa', '.a..', 'b...'], { a: hex('#c6e4b6'), b: hex('#85b996') }, left + x, top + y)
    }
  }, patches(spread(4, '#99c7a0', '#a5d0a6', '#b2d9ad'), 11)),
  props: [
    { name: 'windmill', draw: (layer, x, y) => windmill(layer, x, y, 54, MILL, 24) },
    { name: 'weathercock', draw: (layer, x, y) => {
      vanePole(layer, x, y, 47)
      tuft(layer, x, y, 8, P.turf, 'cock', 3)
    } },
    { name: 'stack', shade: 0, draw: (layer, x, y) => stack(layer, x, y - 52, 26, y, P.stone, P.turf, 23) },
    { name: 'cliff', shade: 0, draw: (layer, x, y) => {
      stack(layer, x - 12, y - 26, 24, y, P.stone, P.turf, 7)
      stack(layer, x + 9, y - 38, 26, y, P.stone, P.turf, 9)
    } },
    { name: 'bridge', shade: 0, draw: (layer, x, y) => {
      ropeBridge(layer, [x - 26, y - 13], [x + 26, y - 13], 9, P.wood, P.wood[2]!, 8)
      for (const dx of [-29, 26]) post(layer, x + dx, y - 25, y - 6, P.wood, 4)
    } },
    { name: 'cloud', outline: false, shade: 0, draw: (layer, x, y) => cloud(layer, x, y - 4, 48, 22, P.cloud, 'map') },
    { name: 'windsock', draw: (layer, x, y) => {
      post(layer, x - 13, y - 42, y, P.wood, 3)
      for (let i = 0; i < 25; i++) {
        const wave = Math.sin(i / 5) * 1.6 + i * 0.12
        const tall = 11 - i * 0.24
        for (let d = 0; d < tall; d++) layer.dot(x - 9 + i, y - 41 + wave + d, pick(Math.floor(i / 5) % 2 ? P.cloth : spread(5, '#8a3f58', '#dd6f62', '#ffb58c'), 0.9 - (d / tall) * 0.6))
      }
      layer.rect(x - 10, y - 42, 2, 12, P.wood[0]!)
      tuft(layer, x - 12, y, 7, P.turf, 'sock', 2)
    } },
    { name: 'cairn', draw: (layer, x, y) => {
      for (const [dx, top, w, h, seed] of [[0, 9, 13, 9, 1], [-1, 16, 10, 8, 2], [1, 22, 7, 7, 3], [0, 27, 4, 5, 4]] as const)
        rock(layer, curve([[x + dx - w, y - top + h / 2], [x + dx - w * 0.6, y - top], [x + dx + w * 0.6, y - top], [x + dx + w, y - top + h / 2], [x + dx + w * 0.6, y - top + h], [x + dx - w * 0.6, y - top + h], [x + dx - w, y - top + h / 2]], 5), P.stone, { seed, grain: 4, cap: 0.36, crack: 0 })
      leaves(layer, [{ x: x - 9, y: y - 2, r: 4, flat: 0.6 }, { x: x + 10, y: y - 1, r: 3, flat: 0.6 }], P.turf, 'cairn', { density: 0.4 })
    } },
    { name: 'kite', shade: 0, draw: (layer, x, y) => {
      const at = (u: number, v: number): Point => [x + 3 + u, y - 30 + v]
      layer.poly([at(-3, -14), at(11, -4), at(2, 12), at(-11, -1)], P.cloth[1]!)
      layer.poly([at(-3, -14), at(0, 0), at(-11, -1)], P.cloth[3]!)
      layer.poly([at(11, -4), at(0, 0), at(2, 12)], mix(P.cloth[0]!, P.stone[0]!, 0.3))
      layer.poly([at(-3, -14), at(11, -4), at(0, 0)], P.copper[3]!)
      layer.line(curve([at(2, 12), at(-3, 18), at(3, 23), at(-3, 29)], 8), P.wood[1]!)
      for (const [u, v] of [[-2, 17], [1, 22], [-1, 27]] as const) layer.poly([at(u - 3, v - 1), at(u + 3, v + 2), at(u + 3, v - 1), at(u - 3, v + 2)], P.gold[2]!)
    } },
    { name: 'grass', draw: (layer, x, y) => {
      tuft(layer, x - 6, y, 14, P.turf, 'g1', 6)
      tuft(layer, x + 3, y, 19, P.turf, 'g2', 9)
      layer.sprite(['.w.', 'wow', '.w.'], { w: hex('#fdf3f6'), o: P.gold[2]! }, x - 11, y - 8)
    } },
  ],
}
