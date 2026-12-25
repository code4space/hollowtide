import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix, pick, spread } from '../../scenes/kit/color.ts'
import { lamp } from '../../scenes/kit/built.ts'
import { bottleKiln, shards, smokestack } from '../../scenes/kit/landmarks.ts'
import { curve } from '../../scenes/kit/layer.ts'
import { KILN } from '../../scenes/palettes.ts'
import { arch, basin, boulder, type Draw, rival, tent } from './parts.ts'

const { brick, glass, rose, rock, wood, fire, iron } = KILN
const slagJetty: Draw = (layer, x, base) => {
  for (const dx of [-18, -8, 2, 12]) layer.rect(x + dx, base - 9, 4, 9, rock[2]!)
  for (let i = 0; i < 9; i++) layer.rect(x - 21 + i * 5, base - 13, 4, 6, (_px, py) => pick(i % 3 === 1 ? spread(4, '#5a3a20', '#b07a3c', '#f0c77a') : glass, 0.8 - (py - base + 13) * 0.1 - (i % 2) * 0.1))
  lamp(layer, x + 18, base - 13, 18, { iron, glass: fire[3]!, core: fire[5]! })
}
const furnaceRow: Draw = (layer, x, base) => {
  bottleKiln(layer, x - 13, base - 4, 32, brick, fire, iron)
  bottleKiln(layer, x + 13, base - 3, 36, brick, fire, iron)
  bottleKiln(layer, x, base, 25, brick, fire, iron)
}
const onlyShade: Draw = (layer, x, base) => {
  layer.rect(x - 16, base - 32, 9, 32, (px, py) => pick(brick, 0.8 - (px - x + 16) * 0.05 - (py % 4 === 0 ? 0.2 : 0)))
  layer.poly([[x - 7, base - 28], [x + 19, base - 5], [x + 19, base], [x - 7, base]], hex('#3b2540'))
  for (const [dx, up] of [[2, 0], [9, 0], [5, 6]] as const) {
    layer.ellipse(x + dx, base - 4 - up, 4, 3.6, hex('#3f8a4f'))
    layer.line([[x + dx - 2, base - 6 - up], [x + dx - 2, base - 3 - up]], hex('#a5d67a'))
    layer.line([[x + dx + 1, base - 7 - up], [x + dx + 1, base - 2 - up]], hex('#a5d67a'))
  }
}
const roses: Draw = (layer, x, base) => {
  for (const [dx, tall, i] of [[-15, 22, 0], [-6, 33, 1], [5, 27, 2], [14, 35, 3]] as const) {
    layer.line(curve([[x + dx, base], [x + dx + 2, base - tall * 0.5], [x + dx, base - tall]], 6), glass[1]!, 2)
    layer.ellipse(x + dx + 4, base - tall * 0.42, 4, 2, glass[3]!)
    const ramp = i % 2 ? glass : rose
    layer.ellipse(x + dx, base - tall, 6, 5.6, ramp[2]!)
    layer.ellipse(x + dx - 1, base - tall - 1, 4.4, 4, ramp[3]!)
    layer.ellipse(x + dx - 1, base - tall - 1, 2.4, 2, ramp[1]!)
    layer.dot(x + dx - 3, base - tall - 3, ramp.at(-1)!)
    layer.dot(x + dx - 1, base - tall - 1, ramp.at(-1)!)
  }
}
const patternShed: Draw = (layer, x, base) => {
  layer.rect(x - 19, base - 20, 38, 20, (px, py) => pick(wood, 0.52 - ((px - x + 19) % 5 === 0 ? 0.2 : 0) - (py > base - 3 ? 0.14 : 0)))
  layer.poly([[x - 23, base - 19], [x - 15, base - 31], [x + 15, base - 31], [x + 23, base - 19]], (px, py) => pick(brick, 0.82 - ((py - base) % 3 === 0 ? 0.24 : 0) - (px - x) / 120))
  layer.rect(x - 9, base - 16, 25, 13, hex('#e9efe2'))
  for (const [dx, up] of [[-6, 6], [-2, 6], [2, 6], [-6, 10], [-2, 10], [2, 10]] as const) layer.rect(x + dx, base - up, 2, 3, hex('#3b6f9c'))
  layer.ellipse(x + 10, base - 9, 4, 4.6, hex('#3b6f9c'))
  layer.ellipse(x + 10, base - 9, 2.6, 3.2, hex('#bfe3ea'))
}
const dunes: Draw = (layer, x, base) => {
  const ash = spread(5, '#2a1c2e', '#4c3a46', '#7d6468')
  for (const [dx, wide, tall] of [[-8, 17, 17], [11, 13, 12], [1, 22, 9]] as const) layer.poly([[x + dx - wide, base], [x + dx - wide * 0.3, base - tall], [x + dx + wide * 0.1, base - tall + 1], [x + dx + wide, base]], (px, py) => pick(ash, px < x + dx - 2 ? 0.86 - (Math.floor(py + px / 3) % 4 === 0 ? 0.3 : 0) : 0.3))
  for (const [dx, up] of [[-15, 4], [-6, 11], [4, 5], [14, 7], [10, 2]] as const) layer.dot(x + dx, base - up, glass[4]!)
  layer.sprite(['y..y'], { y: hex('#ffe680') }, x - 2, base - 4)
}
const sluice: Draw = (layer, x, base) => {
  const water = spread(5, '#1f7f9c', '#4fbcc4', '#d8fbf4')
  basin(layer, x, base, 19, rock.slice(2), water)
  for (const dx of [-13, 9]) layer.rect(x + dx, base - 35, 4, 27, (px) => pick(wood, px - x - dx < 2 ? 0.75 : 0.4))
  layer.rect(x - 16, base - 37, 32, 4, wood[3]!)
  layer.rect(x - 9, base - 31, 18, 12, (px) => pick(wood, 0.5 - ((px - x) % 4 === 0 ? 0.24 : 0)))
  layer.rect(x - 1, base - 42, 2, 11, iron)
  layer.fill(x - 6, base - 19, x + 5, base - 8, (px, py) => pick(water, 0.55 + noise(px * 1.4, py / 5, 4) * 0.5))
}
const mast: Draw = (layer, x, base) => {
  boulder(layer, x, base, 28, 13, rock.slice(1), 5)
  layer.line([[x - 9, base - 9], [x, base - 50]], iron, 2)
  layer.line([[x + 9, base - 9], [x, base - 50]], iron, 2)
  for (const up of [16, 24, 32, 40]) layer.line([[x - 9 + (up / 50) * 9, base - up], [x + 9 - (up / 50) * 9, base - up - 4]], rock[4]!)
  for (const up of [28, 35, 42]) layer.ellipse(x, base - up, 5, 2, wood[4]!)
  layer.ellipse(x, base - 53, 4, 4, hex('#8fd3f4'))
  layer.ellipse(x - 1, base - 54, 2, 2, hex('#ffffff'))
  const bolt = hex('#ffe97a')
  layer.line([[x + 3, base - 55], [x + 10, base - 60], [x + 9, base - 54], [x + 17, base - 58]], bolt, 2)
  layer.line([[x - 3, base - 52], [x - 9, base - 55], [x - 10, base - 49], [x - 17, base - 50]], bolt, 2)
}
const seventh: Draw = (layer, x, base) => {
  smokestack(layer, x + 9, base - 2, 11, 42, brick.map((ink) => mix(ink, hex('#8f86a0'), 0.55)), rock[1]!)
  arch(layer, x - 7, base, 24, 20, brick.map((ink) => mix(ink, hex('#8f86a0'), 0.45)), hex('#1f1026'))
  for (const [dx, up] of [[-12, 4], [-7, 5], [-3, 3]] as const) layer.sprite(['y.y'], { y: hex('#ffe680') }, x + dx, base - up)
}
const greatFurnace: Draw = (layer, x, base) => {
  bottleKiln(layer, x, base, 60, brick, fire, iron)
  arch(layer, x, base, 26, 21, rock, fire[2]!)
  layer.ellipse(x, base - 4, 6, 6, fire[4]!)
  layer.rect(x - 7, base - 7, 15, 1, iron)
  layer.rect(x - 7, base - 3, 15, 1, iron)
  for (const side of [-20, 19]) {
    layer.rect(x + side - 1, base - 18, 3, 18, iron)
    layer.ellipse(x + side, base - 21, 4, 4, fire[2]!)
    layer.ellipse(x + side, base - 21, 2, 3, fire[4]!)
  }
}
export const KILN_PLACES: Record<string, Draw | string> = {
  jetty: slagJetty, row: furnaceRow, shade: onlyShade, garden: roses, annealer: 'workyard', rim: (layer, x, base) => rival(layer, x, base, spread(4, '#8c3c3b', '#ff7a2c', '#ffe680'), wood[1]),
  shed: patternShed, dunes, sluice, coil: mast, flue: seventh, furnace: greatFurnace,
  cistern: (layer, x, base) => {
    basin(layer, x, base, 20, rock.slice(2), spread(5, '#1f7f9c', '#4fbcc4', '#d8fbf4'))
    shards(layer, x - 15, base - 9, 14, glass, 'ci', 4)
    shards(layer, x + 16, base - 8, 10, glass, 'cj', 4)
  },
  bank: (layer, x, base) => {
    bottleKiln(layer, x + 8, base - 3, 36, brick, fire, iron)
    tent(layer, x - 9, base, spread(5, '#7a3a50', '#f0a35c', '#fff0c8'), { width: 26, height: 18 })
  },
}
