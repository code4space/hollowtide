import { hex } from '../kit/color.ts'
import type { Layer, Point } from '../scenes/kit/layer.ts'
import { piece } from '../scenes/title/sheet.ts'

const BODY = hex('#241d4c')
const RIM = hex('#a8628c')
const [W, H] = [26, 38]

const coat = (layer: Layer, wide: number, shoulders: number) => {
  layer.poly([[13 - wide / 2, H], [13 - wide / 2 + 2, shoulders + 4], [13 - 3, shoulders], [13 + 3, shoulders], [13 + wide / 2 - 2, shoulders + 4], [13 + wide / 2, H]], BODY)
  layer.rect(11, shoulders - 4, 5, 6, BODY)
}
const shape = (layer: Layer, ...points: Point[]) => layer.poly(points, BODY)

// Watchers, dark against the evening
const FOLK: readonly ((layer: Layer) => void)[] = [
  (layer) => { coat(layer, 20, 19); layer.ellipse(13, 13, 5, 5.6, BODY); layer.rect(6, 8, 15, 2, BODY); layer.rect(9, 3, 9, 6, BODY) },
  (layer) => { coat(layer, 17, 21); layer.ellipse(13, 15, 5.4, 5.4, BODY); layer.ellipse(7, 10, 3, 3, BODY); layer.ellipse(19, 10, 3, 3, BODY) },
  (layer) => { coat(layer, 21, 24); layer.ellipse(13, 18, 8, 7, BODY); shape(layer, [6, 15], [6, 5], [12, 12]); shape(layer, [20, 15], [20, 5], [14, 12]) },
  (layer) => { coat(layer, 18, 17); layer.ellipse(13, 11, 5, 5.4, BODY); layer.line([[17, 9], [21, 14], [21, 24]], BODY, 3) },
  (layer) => { coat(layer, 22, 26); layer.ellipse(13, 20, 9, 8, BODY); shape(layer, [9, 14], [13, 4], [17, 14]) },
  (layer) => { coat(layer, 19, 19); layer.ellipse(13, 15, 6, 5, BODY); shape(layer, [5, 14], [13, 1], [21, 14]) },
]

export const crowd = FOLK.map((draw, i) => piece(`folk-${i}`, W, H, [13, H - 1], (layer: Layer) => {
  draw(layer)
  const solid = (x: number, y: number) => layer.has(x, y)
  const edge: Point[] = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y) && !solid(x, y - 1)) edge.push([x, y])
  for (const [x, y] of edge) layer.dot(x, y, RIM)
}))
