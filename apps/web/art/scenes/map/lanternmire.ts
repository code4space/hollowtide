import { hex } from '../../kit/color.ts'
import { boat, house, lamp, post } from '../kit/built.ts'
import { spread, tones, type Ramp } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { hangLamps, mangrove } from '../kit/landmarks.ts'
import { tuft } from '../kit/nature.ts'
import { LANTERNMIRE as P } from '../palettes.ts'
import { toadstool } from '../battle/lanternmire.ts'
import { patches, scatter, tiled, type MapArt } from './kit.ts'

const LEAF = P.leaf.slice(1)
const DIM = spread(4, '#123643', '#2c6a5c')

// Notched floating leaf
function pad(layer: Layer, x: number, y: number, r: number, notch: number, tones: Ramp = P.lily) {
  layer.ellipse(x, y + 1, r, r * 0.6, tones[0]!)
  layer.ellipse(x, y, r, r * 0.6, (px, py) => {
    const angle = Math.atan2((py - y) / 0.6, px - x)
    return Math.abs(angle - notch) < 0.36 ? undefined : tones[py < y - r * 0.12 ? 3 : 2]!
  })
}
function bloom(layer: Layer, x: number, y: number) {
  layer.sprite(['...p...', '.p.P.p.', 'pPpPpPp', '.PPoPP.', '..qPq..'], { p: P.petal[3]!, P: P.petal[2]!, q: P.petal[1]!, o: hex('#ffd878') }, x - 3, y - 5)
}

export const lanternmire: MapArt = {
  palette: { sea: '#163e4b', foam: '#4f9080', sand: '#6b7460', ground: '#3f6f61', path: '#c9a469', ink: '#0b1626' },
  sea: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(2, 5)) layer.rect(left + x, top + y, 5 + (i % 3) * 3, 1, hex('#2f6a6a'))
    pad(layer, left + 13, top + 31, 4, 0.5, DIM)
    pad(layer, left + 21, top + 34, 2.6, 2.2, DIM)
    layer.dot(left + 30, top + 21, hex('#8a7a55'))
  }, patches(spread(4, '#123643', '#163e4b', '#1b4854'), 6)),
  ground: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(5, 8)) {
      if (i % 4 === 3) layer.sprite(['.a.', 'aba', '.a.'], { a: hex('#5a8f74'), b: hex('#8fbf8a') }, left + x, top + y)
      else layer.sprite(['a.b', 'abb'], { a: hex('#5b8a70'), b: hex('#33605a') }, left + x, top + y)
    }
  }, patches(spread(4, '#386459', '#3f6f61', '#477a68'), 9)),
  props: [
    { name: 'lamptree', draw: (layer, x, y) => {
      const tips = mangrove(layer, x, y, 50, { bark: P.bark.slice(1), leaf: LEAF }, 'mapA', { reach: 0.95 })
      hangLamps(layer, [[tips[0]![0] + 2, y - 38], [tips[1]![0] + 2, y - 36], [tips[3]![0], y - 38], [tips[4]![0] - 1, y - 36]], 5, P.lamp)
    } },
    { name: 'mangrove', draw: (layer, x, y) => void mangrove(layer, x, y, 48, { bark: P.bark.slice(1), leaf: LEAF, moss: P.leaf[4]! }, 'mapB', { reach: 1 }) },
    { name: 'stilthut', draw: (layer, x, y) => {
      for (const [dx, top] of [[-17, 18], [-6, 18], [6, 18], [16, 18]] as const) post(layer, x + dx, y - top, y, P.wood, 3)
      layer.line([[x - 15, y - 3], [x - 5, y - 15]], P.wood[1]!, 2)
      layer.rect(x - 22, y - 20, 45, 4, (px) => P.wood[px % 5 ? 4 : 1]!)
      house(layer, { x: x - 17, base: y - 20, width: 35, height: 16, front: 0.5, roof: 0.62, walls: P.wood, tiles: P.lily, windows: { frame: P.wood[0]!, pane: hex('#ffae4c'), bright: hex('#fff0a8') }, seed: 'hut', door: P.wood[1]! })
      hangLamps(layer, [[x + 21, y - 33]], 2, P.lamp)
    } },
    { name: 'lamppost', draw: (layer, x, y) => {
      lamp(layer, x - 4, y, 34, P.lamp, 8)
      tuft(layer, x - 6, y, 9, LEAF, 'lp1', -2)
      tuft(layer, x - 1, y, 7, LEAF, 'lp2', 2)
    } },
    { name: 'lilies', shade: 0, draw: (layer, x, y) => {
      pad(layer, x - 9, y - 8, 9, 0.4)
      pad(layer, x + 9, y - 6, 8, 2.4)
      pad(layer, x + 2, y - 15, 6, -1.4)
      bloom(layer, x - 8, y - 9)
      bloom(layer, x + 3, y - 15)
    } },
    { name: 'toadstools', draw: (layer, x, y) => {
      toadstool(layer, x - 4, y - 1, 20)
      toadstool(layer, x + 8, y, 12)
      toadstool(layer, x - 14, y, 9)
    } },
    { name: 'reeds', draw: (layer, x, y) => {
      tuft(layer, x, y, 26, LEAF, 'reed', 3)
      for (const [dx, top] of [[-6, 27], [1, 32], [8, 25]] as const) {
        layer.line([[x + dx * 0.4, y - 2], [x + dx, y - top]], P.leaf[4]!)
        layer.rect(x + dx - 1, y - top, 3, 8, P.wood[2]!)
        layer.rect(x + dx - 1, y - top, 1, 8, P.wood[4]!)
      }
    } },
    { name: 'walkway', shade: 0, draw: (layer, x, y) => {
      for (const dx of [-20, -2, 16]) post(layer, x + dx, y - 16, y, P.wood, 4)
      layer.poly([[x - 25, y - 15], [x + 24, y - 15], [x + 24, y - 9], [x - 25, y - 9]], (px, py) => P.wood[px % 6 === 0 ? 0 : py < y - 13 ? 5 : 3]!)
      layer.rect(x - 25, y - 9, 50, 2, P.wood[1]!)
      hangLamps(layer, [[x + 18, y - 24]], 0, P.lamp)
    } },
    { name: 'punt', shade: 0, draw: (layer, x, y) => {
      boat(layer, { x, y, length: 42, hull: P.wood, trim: P.wood[5]!, inside: P.wood[0]! })
      layer.line([[x - 8, y - 8], [x + 12, y - 34]], P.wood[4]!)
      layer.line(curve([[x - 18, y - 11], [x - 21, y - 19], [x - 15, y - 22]], 8), P.lamp.iron)
      hangLamps(layer, [[x - 14, y - 22]], 1, P.lamp)
    } },
    { name: 'stump', draw: (layer, x, y) => {
      layer.line(curve([[x - 13, y], [x - 7, y - 5], [x - 5, y - 13]], 8), P.bark[2]!, 4)
      layer.line(curve([[x + 13, y], [x + 7, y - 5], [x + 5, y - 13]], 8), P.bark[1]!, 4)
      layer.rect(x - 7, y - 17, 14, 17, (px, py) => P.bark[px < x - 2 ? 4 : (px + py) % 5 ? 3 : 2]!)
      layer.ellipse(x, y - 17, 7.4, 3.4, P.wood[4]!)
      layer.ellipse(x, y - 17, 4.4, 1.9, P.wood[3]!)
      layer.ellipse(x, y - 17, 1.6, 0.8, P.wood[1]!)
      layer.sprite(['.c.', 'www'], { c: tones('#ffb24f')[0]!, w: hex('#f4ead2') }, x + 2, y - 21)
    } },
  ],
}
