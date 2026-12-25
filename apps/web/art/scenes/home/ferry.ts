import { noise } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { lantern } from '../kit/built.ts'
import { sash, type Pane } from './cottage.ts'
import { cord, grain, sprite } from './kit.ts'
import type { Mood } from './moods.ts'
import { PERRIN } from './perrin.ts'

const [W, H, UP] = [286, 132, 16]
const SHEER = curve([[4, 38], [44, 52], [120, 60], [200, 56], [250, 44], [282, 24]], 12).map(([x, y]): Point => [x, y + UP])
const sheerAt = (x: number) => {
  const next = SHEER.findIndex(([px]) => px >= x)
  if (next <= 0) return UP + (next ? 24 : 38)
  const [[ax, ay], [bx, by]] = [SHEER[next - 1]!, SHEER[next]!]
  return ay + ((x - ax) / (bx - ax || 1)) * (by - ay)
}
const PORT: Pane[] = [{ x: 34, y: 26, width: 16, height: 14 }, { x: 64, y: 26, width: 16, height: 14 }]

function hull(layer: Layer, mood: Mood) {
  const keel = curve([[282, 24], [272, 58], [250, 92], [220, 113], [60, 113], [26, 96], [10, 66], [4, 38]], 10).map(([x, y]): Point => [x, y + UP])
  layer.poly([...SHEER, ...keel], (x, y) => {
    const up = y - sheerAt(x)
    const plank = Math.floor(up / 7)
    const ramp: Ramp = up < 9 ? mood.cream : up > 44 ? mood.teal : mood.coral
    const tone = 0.78 - up * 0.0062 - Math.max(0, x - 150) / 420 - (Math.floor(up) % 7 === 0 ? 0.2 : 0) + ((plank * 37 + Math.floor(x / 46)) % 5 === 0 ? 0.06 : 0)
    return grain(ramp, tone, x, y, 33)
  })
  // Rubbing strake, weed at the lost water line
  layer.line(SHEER.map(([x, y]): Point => [x, y + 10]), mood.wood[1]!, 3)
  layer.line(SHEER.map(([x, y]): Point => [x, y + 9]), mood.wood[4]!, 1)
  layer.line(SHEER, mood.wood[0]!, 4)
  layer.line(SHEER.map(([x, y]): Point => [x, y - 1]), mood.wood[5]!, 2)
  layer.fill(0, 88 + UP, W - 1, H - 1, (x, y) => (layer.has(x, y) && noise(x / 8, 2, 6) * 14 + 90 + UP < y ? mix(layer.color(x, y), mood.weed[noise(x / 3, y / 3, 7) > 0.5 ? 2 : 1]!, 0.6) : undefined))
  for (const [x, y] of [[40, 82], [104, 92], [168, 90], [226, 78]] as const) {
    layer.ellipse(x, y, 7, 7.5, mood.iron[0]!)
    layer.ellipse(x, y, 6, 6.4, (px, py) => pick(mood.iron, 0.6 - (px - x) * 0.05 - (py - y) * 0.03))
    layer.ellipse(x, y, 2.4, 2.6, mood.iron[0]!)
    layer.line([[x, y - 7], [x + 1, sheerAt(x)]], mood.sand[1]!, 1)
  }
  layer.sprite(['.ww..ww..www.', 'w..w.w.w.w...', 'w....ww..ww..', 'w..w.w...w...', '.ww..w...www.'], { w: mood.cream.at(-1)! }, 238, 74)
}

function cabin(layer: Layer, mood: Mood) {
  layer.poly([[20, 66], [22, 14], [96, 14], [96, 78]], (x, y) => pick(mood.cream, 0.8 - ((y - 14) % 7 === 0 ? 0.16 : 0) - (x - 22) / 300 - (y > 54 ? 0.12 : 0) - (y < 19 ? 0.2 : 0)))
  layer.poly([[96, 14], [116, 11], [116, 78], [96, 78]], (_x, y) => pick(mood.cream, 0.34 - ((y - 14) % 7 === 0 ? 0.14 : 0)))
  layer.poly([[13, 15], [17, 5], [118, 3], [123, 12], [101, 16]], (x, y) => pick(mood.teal, 0.86 - (y - 3) * 0.045 - x / 420 - ((x + y) % 11 === 0 ? 0.12 : 0)))
  layer.line([[13, 15], [101, 16], [123, 12]], mood.teal[0]!, 2)
  for (const pane of PORT) sash(layer, pane, mood.window, mood.wood[2]!)
  layer.ellipse(90, 34, 5, 5, (x, y) => (Math.hypot(x - 90, y - 34) < 2 ? mood.cream[2]! : mood[Math.floor((Math.atan2(y - 34, x - 90) / Math.PI + 1) * 4) % 2 ? 'cream' : 'coral'][3]!))
  layer.rect(38, 0, 6, 7, mood.iron[2]!)
  layer.rect(37, 0, 8, 2, mood.iron[4]!)
}

const back = sprite('ferry-back', W, H, [0, H - 2], (layer, mood) => {
  cabin(layer, mood)
  for (let x = 128; x < 262; x += 17) layer.rect(x, sheerAt(x) - 13, 2, 14, (_x, y) => pick(mood.wood, 0.8 - (y % 3) * 0.08))
  layer.line(curve([[126, 46], [190, 43], [232, 35], [264, 22]], 10).map(([x, y]): Point => [x, y + UP]), mood.wood[4]!, 2)
}, { panes: PORT.flatMap(({ x, y, width, height }): Point[] => [[x, y - H + 2], [width, height]]), stack: [[41, -H + 1]] })
const ferry = sprite('ferry', W, H, [0, H - 2], (layer, mood) => {
  hull(layer, mood)
  lantern(layer, 268, 4 + UP, mood.lamp)
  layer.rect(268, 10 + UP, 1, 18, mood.iron[1]!)
}, { lamps: [[268, 7 + UP - H + 2]] })

const mast = sprite('mast', 150, 212, [74, 210], (layer, mood) => {
  layer.line([[74, 210], [74, 8]], (x, y) => grain(mood.wood, 0.9 - (x - 71) * 0.14, y, x, 41), (t) => 7 - t * 3)
  layer.line([[74, 14], [146, 196]], mood.iron[1]!, 1)
  layer.line([[74, 14], [4, 200]], mood.iron[1]!, 1)
  for (let i = 1; i < 8; i++) layer.line([[74 - i * 8.6, 14 + i * 23.4], [74, 14 + i * 23.4]], mix(mood.iron[2]!, mood.sand[2]!, 0.4), 1)
  layer.ellipse(74, 7, 3, 3, mood.gold[3]!)
})

const canvasSail = sprite('ferry-sail', 124, 148, [112, 4], (layer, mood) => {
  layer.poly([[110, 5], [111, 128], [58, 138], [6, 130], [20, 92], [52, 42]], (x, y) => {
    const seam = (x * 0.5 + y) % 23 < 1.2
    const fold = Math.sin(x / 9 + y / 34) * 0.12
    const inPatch = (px: number, py: number, w: number, h: number) => x >= px && x < px + w && y >= py && y < py + h
    const red = inPatch(62, 62, 20, 17)
    const blue = inPatch(34, 104, 16, 14)
    const stitch = (inPatch(61, 61, 22, 19) && !red) || (inPatch(33, 103, 18, 16) && !blue)
    if (stitch) return (x + y) % 3 ? mood.cream[1]! : mood.wood[1]!
    return pick(red ? mood.coral : blue ? mood.teal : mood.cream, 0.74 + fold - (seam ? 0.22 : 0) - (y > 118 ? 0.14 : 0) - (110 - x) / 620)
  })
  layer.line([[114, 126], [2, 135]], (x, y) => grain(mood.wood, 0.72, x, y, 45), 5)
  for (let x = 14; x < 108; x += 12) layer.rect(x, 128 + (112 - x) * 0.065, 2, 5, mood.sand[3]!)
})
const pennant = sprite('pennant', 34, 14, [1, 6], (layer, mood) => {
  layer.poly([[1, 1], [33, 6], [1, 12]], (x, y) => pick(x % 14 < 7 ? mood.coral : mood.cream, 0.72 - (y > 6 ? 0.24 : 0)))
})

const gangplank = sprite('gangplank', 92, 58, [12, 48], (layer, mood) => {
  layer.poly([[2, 42], [68, 20], [88, 24], [32, 53]], (x, y) => {
    const along = (x - 2) * 0.86 + (42 - y) * 0.6
    const tread = Math.floor(along) % 10 < 2
    return grain(mood.wood, tread ? 0.22 : 0.78, x + y, along, 46)
  })
  layer.line([[32, 54], [88, 25]], mood.wood[0]!, 3)
  layer.line([[2, 42], [68, 20]], mood.wood[5]!, 1)
  for (const [x, y] of [[5, 42], [66, 21]] as const) {
    layer.rect(x, y - 20, 3, 21, mood.wood[2]!)
    layer.rect(x, y - 21, 3, 2, mood.gold[2]!)
  }
  cord(layer, [[7, 24], [36, 22], [67, 3]], mood.sand, 1)
})

export const FERRY = [back, ferry, mast, canvasSail, pennant, gangplank, ...PERRIN]
