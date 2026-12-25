import { hex } from '../../kit/color.ts'
import { boat, lantern, post } from '../kit/built.ts'
import { mix, pick, spread } from '../kit/color.ts'
import { curve, type Point } from '../kit/layer.ts'
import { moonDial, observatory, shards, turned } from '../kit/landmarks.ts'
import { rock } from '../kit/nature.ts'
import { STILLWATER as P } from '../palettes.ts'
import { patches, scatter, tiled, type MapArt } from './kit.ts'

const LAMP = { iron: hex('#2a2348'), glass: hex('#ffc766'), core: hex('#fffbe0') }

export const stillwater: MapArt = {
  palette: { sea: '#1f4f86', foam: '#a6e0d8', sand: '#8b91ae', ground: '#5a6a9a', path: '#f3cf7f', ink: '#12143a' },
  sea: () => tiled((layer, left, top) => {
    // Straight, unmoving light
    for (const [x, y, i] of scatter(5, 7)) layer.rect(left + x, top + y, 6 + (i % 4) * 4, 1, hex(i % 3 ? '#2c6699' : '#4b93b0'))
    for (const [x, y] of [[9, 12], [33, 37]] as const) layer.sprite(['..a..', '..b..', 'abcba', '..b..', '..a..'], { a: hex('#2f6c9e'), b: hex('#6fb4c4'), c: hex('#e2fbf0') }, left + x, top + y)
  }, patches(spread(4, '#1b467c', '#1f4f86', '#245a90'), 7, { grain: 16 })),
  ground: () => {
    const layer = patches(spread(4, '#536292', '#5a6a9a', '#6373a2'), 13)
    layer.each((color, x, y) => {
      const row = Math.floor(y / 12)
      const along = (x + (row % 2) * 12) % 24
      if (y % 12 === 0 || along === 0) return mix(color, hex('#3f4b7c'), 0.6)
      return y % 12 === 1 || along === 1 ? mix(color, hex('#8592ba'), 0.32) : undefined
    })
    return tiled((wide, left, top) => {
      wide.line([[left + 6, top + 16], [left + 9, top + 19], [left + 8, top + 22]], hex('#47548a'))
      wide.line([[left + 31, top + 40], [left + 35, top + 42]], hex('#47548a'))
      wide.sprite(['.a', 'ab'], { a: hex('#8fd0cc'), b: hex('#4a93a6') }, left + 40, top + 7)
    }, layer)
  },
  props: [
    { name: 'observatory', draw: (layer, x, y) => observatory(layer, x + 2, y, 56, P.stone, P.brass, P.gold, P.hole) },
    { name: 'moondial', draw: (layer, x, y) => {
      layer.poly([[x - 15, y], [x - 10, y - 9], [x + 10, y - 9], [x + 15, y]], (px) => pick(P.stone, 0.8 - (px - x + 15) / 50))
      layer.rect(x - 12, y - 11, 25, 2, P.stone.at(-1)!)
      moonDial(layer, x, y - 26, 16, P.brass, hex('#1d2a66'), hex('#fff2c2'))
    } },
    { name: 'shipribs', draw: (layer, x, y) => {
      layer.line(curve([[x - 26, y - 3], [x, y - 1], [x + 26, y - 5]], 9), P.wood[1]!, 5)
      layer.line(curve([[x - 26, y - 5], [x, y - 3], [x + 26, y - 7]], 9), P.wood[3]!, 1.6)
      for (let i = 0; i < 6; i++) {
        const [rx, tall] = [x - 21 + i * 8.4, 25 + Math.sin((i / 5) * Math.PI) * 14]
        layer.line(curve([[rx, y - 3], [rx - 4, y - tall * 0.55], [rx + 3, y - tall]], 9), P.wood[2]!, (t) => 4 - t * 1.6)
        layer.line(curve([[rx - 1, y - 3], [rx - 5, y - tall * 0.55], [rx + 2, y - tall]], 9), P.wood[4]!)
      }
    } },
    { name: 'frozenspray', draw: (layer, x, y) => shards(layer, x, y - 2, 30, P.wall.slice(3), 'spray', 8) },
    { name: 'telescope', draw: (layer, x, y) => {
      for (const dx of [-9, 0, 9]) layer.line([[x, y - 19], [x + dx, y]], P.wood[dx < 0 ? 4 : 2]!, 2)
      layer.line([[x + 11, y - 13], [x - 14, y - 34]], P.brass[1]!, 8)
      layer.line([[x + 10, y - 15], [x - 14, y - 35]], P.brass[3]!, 4.4)
      layer.line([[x + 8, y - 18], [x - 14, y - 36]], P.brass[5]!)
      layer.line([[x - 11, y - 38], [x - 18, y - 30]], P.brass[4]!, 3)
      layer.ellipse(x, y - 20, 3, 3, P.brass[2]!)
    } },
    { name: 'sealstone', draw: (layer, x, y) => {
      rock(layer, [[x - 12, y], [x - 13, y - 20], [x - 6, y - 31], [x + 6, y - 31], [x + 12, y - 21], [x + 12, y]], P.stone, { seed: 8, grain: 7, tall: 1.4, cap: 0.12 })
      layer.ellipse(x, y - 17, 7.4, 7.4, P.brass[1]!)
      layer.ellipse(x, y - 17, 6, 6, hex('#1f6f8f'))
      layer.line(Array.from({ length: 24 }, (_, i): Point => [x + Math.cos(i / 3) * i * 0.2, y - 17 + Math.sin(i / 3) * i * 0.2]), hex('#c6f5e2'))
    } },
    { name: 'lampbuoy', shade: 0, draw: (layer, x, y) => {
      turned(layer, x, y, 13, { ramp: spread(6, '#5a2446', '#c4504f', '#ffb081'), half: (v) => 10.5 - Math.abs(v - 0.55) * 8, mark: (_u, v, tone) => (v > 0.45 && v < 0.62 ? 1 : tone) })
      for (const [from, to] of [[-7, -2], [7, 2]] as const) layer.line([[x + from, y - 13], [x + to, y - 29]], P.wood[1]!, 1.6)
      layer.line([[x - 5, y - 20], [x + 5, y - 20]], P.wood[1]!)
      lantern(layer, x, y - 35, LAMP)
    } },
    { name: 'pillars', draw: (layer, x, y) => {
      for (const [dx, h] of [[-10, 40], [9, 24]] as const) {
        post(layer, x + dx - 4, y - h, y, P.stone, 9)
        layer.rect(x + dx - 6, y - 3, 13, 3, P.stone[4]!)
      }
      layer.rect(x - 16, y - 42, 13, 3, P.stone.at(-1)!)
      layer.ellipse(x - 10, y - 46, 4, 4, P.brass[3]!)
      layer.ellipse(x - 11, y - 47, 1.5, 1.5, P.brass[5]!)
      layer.poly([[x + 4, y - 24], [x + 8, y - 28], [x + 11, y - 25], [x + 14, y - 27], [x + 14, y - 22], [x + 4, y - 22]], P.stone[5]!)
    } },
    { name: 'heldship', draw: (layer, x, y) => {
      boat(layer, { x, y: y - 2, length: 46, turn: -12, flip: true, hull: P.wood, trim: P.wood[5]!, inside: P.wood[0]!, mast: 40, sail: spread(5, '#4a5a94', '#8fa3c8', '#dfe8ee') })
      shards(layer, x - 16, y - 1, 11, P.wall.slice(4), 'hs', 5)
      shards(layer, x + 17, y - 1, 9, P.wall.slice(4), 'ht', 5)
    } },
  ],
}
