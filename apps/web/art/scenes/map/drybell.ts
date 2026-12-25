import { hex } from '../../kit/color.ts'
import { boat, post, rope } from '../kit/built.ts'
import { spread, tones } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { bell, bellTower } from '../kit/landmarks.ts'
import { palm, rock, tuft } from '../kit/nature.ts'
import { DRYBELL as P } from '../palettes.ts'
import { net, patches, scatter, tiled, type MapArt } from './kit.ts'

const SEA = spread(4, '#2f9fc0', '#38aac6', '#43b5cc')
const GRASS = spread(4, '#d8c88a', '#dfd194', '#e6da9f')

const anchor = (layer: Layer, x: number, y: number) => {
  const iron = tones('#3a3f58', '#59637c', '#8a95a4')
  layer.line([[x - 5, y - 27], [x + 2, y - 5]], iron[1]!, 3)
  layer.line([[x - 6, y - 27], [x + 1, y - 5]], iron[2]!)
  layer.line(curve([[x - 11, y - 10], [x - 5, y - 1], [x + 3, y - 3], [x + 11, y - 9], [x + 12, y - 15]], 8), iron[1]!, 3.4)
  layer.line(curve([[x - 11, y - 11], [x - 5, y - 2], [x + 3, y - 4], [x + 11, y - 10]], 8), iron[2]!)
  layer.line([[x - 11, y - 20], [x + 3, y - 24]], P.wood[3]!, 3)
  layer.ellipse(x - 6, y - 30, 3.4, 3.4, iron[2]!)
  layer.ellipse(x - 6, y - 30, 1.5, 1.5, iron[0]!)
}

export const drybell: MapArt = {
  palette: { sea: '#38aac6', foam: '#c9f1ea', sand: '#f7e6bd', ground: '#dfd194', path: '#a8734f', ink: '#3d3150' },
  sea: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(4, 5)) layer.line([[left + x, top + y], [left + x + 2, top + y - 1], [left + x + 4 + (i % 3), top + y - 1], [left + x + 6 + (i % 3), top + y]], hex('#7fd3d8'))
  }, net(patches(SEA, 3), 8, hex('#6fcbd4'), { cell: 16, width: 0.11, amount: 0.3, gap: 0.24 })),
  ground: () => tiled((layer, left, top) => {
    for (const [x, y, i] of scatter(7, 7)) {
      if (i % 3 === 2) layer.rect(left + x, top + y, 2, 1, hex('#f6ecc4'))
      else layer.sprite(['b...a', '.b.a.', '.bba.'], { a: hex('#a9b06a'), b: hex('#c3c47a') }, left + x, top + y, i % 2 === 0)
    }
  }, patches(GRASS, 12, { flat: 0.9 })),
  props: [
    { name: 'belltower', draw: (layer, x, y) => bellTower(layer, x, y, 54, P.tower) },
    { name: 'palm', draw: (layer, x, y) => palm(layer, x - 4, y, 38, 9, { trunk: P.wood, leaf: P.bush }, 'map') },
    { name: 'palms', draw: (layer, x, y) => {
      palm(layer, x + 4, y - 3, 25, 8, { trunk: P.wood, leaf: P.bush }, 'm3')
      palm(layer, x + 1, y, 32, -8, { trunk: P.wood, leaf: P.bush }, 'm2')
    } },
    { name: 'wreck', draw: (layer, x, y) => {
      boat(layer, { x, y, length: 52, turn: 11, hull: P.grey, trim: P.wood[4]!, inside: P.wood[0]!, mast: 40 })
      layer.poly([[x - 14, y - 9], [x - 7, y - 7], [x - 8, y - 3], [x - 15, y - 5]], P.wood[0]!)
      layer.poly([[x + 6, y - 6], [x + 13, y - 5], [x + 12, y - 1], [x + 5, y - 2]], P.wood[0]!)
    } },
    { name: 'dinghy', draw: (layer, x, y) => {
      boat(layer, { x, y, length: 38, turn: -6, hull: spread(6, '#7d2f45', '#cb5c50', '#f7a574'), trim: hex('#fdf3dc'), inside: P.wood[0]!, stripe: hex('#fdf3dc'), flip: true })
    } },
    { name: 'bellpost', draw: (layer, x, y) => {
      post(layer, x - 11, y - 36, y, P.wood, 4)
      layer.rect(x - 14, y - 36, 26, 4, P.wood[3]!)
      layer.rect(x - 14, y - 36, 26, 1, P.wood[5]!)
      layer.line([[x - 8, y - 24], [x - 1, y - 33]], P.wood[2]!, 2)
      bell(layer, x + 5, y - 30, 14, P.tower.bronze)
      rope(layer, [x + 5, y - 13], [x + 6, y - 7], 0, P.wood[5]!)
    } },
    { name: 'driftwood', draw: (layer, x, y) => {
      layer.line(curve([[x - 18, y - 3], [x - 4, y - 7], [x + 8, y - 4], [x + 19, y - 8]], 9), P.grey[1]!, (t) => 8 - t * 4)
      layer.line(curve([[x - 18, y - 4], [x - 4, y - 8], [x + 8, y - 5], [x + 19, y - 9]], 9), P.grey[3]!, (t) => 5 - t * 3)
      layer.line(curve([[x - 16, y - 6], [x - 4, y - 10], [x + 8, y - 6]], 9), P.grey[5]!)
      layer.line(curve([[x + 1, y - 7], [x + 4, y - 15], [x + 11, y - 19]], 9), P.grey[3]!, (t) => 4 - t * 2.4)
      layer.line(curve([[x - 8, y - 7], [x - 12, y - 14], [x - 11, y - 18]], 9), P.grey[4]!, (t) => 3 - t * 1.6)
      layer.ellipse(x - 18, y - 4, 2.4, 3.4, P.grey[4]!)
      layer.ellipse(x - 18, y - 4, 1, 1.6, P.grey[1]!)
    } },
    { name: 'shells', draw: (layer, x, y) => {
      layer.sprite(['....s....', '..sSsSs..', '.sSssSsS.', 'sSssSssSs', 'sSssSssSs', '.sSsSsSs.', '..SsSsS..', '...SSS...'], { s: hex('#ffe0cf'), S: hex('#ee907e') }, x - 11, y - 9)
      layer.sprite(['......a.', '.....ab.', '...aab..', '.aabbc..', 'aabbac..', 'abbaacc.', '.baacc..', '..bcc...'], { a: hex('#fff3da'), b: hex('#e0b184'), c: hex('#a9785f') }, x + 1, y - 15)
      layer.sprite(['...s...', '...s...', 'ssssSSS', '.sssSS.', '.ss.SS.', '.s...S.'], { s: hex('#f7b05c'), S: hex('#cf7440') }, x + 5, y - 5)
    } },
    { name: 'anchor', draw: anchor },
    { name: 'dunegrass', draw: (layer, x, y) => {
      rock(layer, [[x - 12, y], [x - 11, y - 7], [x - 4, y - 11], [x + 4, y - 8], [x + 8, y]], P.tower.stone, { seed: 4, grain: 4 })
      tuft(layer, x - 7, y, 13, P.bush, 'd1', -2)
      tuft(layer, x + 7, y, 19, P.bush, 'd2', 3)
    } },
  ],
}
