import { noise, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { sash, stack } from '../home/cottage.ts'
import { cord, grain, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

// 0 half asleep, 1 mended, 2 freshly painted
type Care = 0 | 1 | 2
const [W, H] = [214, 196]
const [LEFT, RIGHT, BASE] = [20, 194, H - 3]
const [EAVES, PEAK] = [BASE - 92, 14]
const MIDDLE = (LEFT + RIGHT) / 2
const DOOR = { x: MIDDLE - 27, y: BASE - 62, width: 54, height: 58 }
const EYE = { x: MIDDLE, y: EAVES - 24, r: 13 }
const PANES = [{ x: LEFT + 17, y: EAVES + 24, width: 18, height: 20 }, { x: RIGHT - 35, y: EAVES + 24, width: 18, height: 20 }]
const eaveAt = (x: number) => PEAK + 6 + (Math.abs(x - MIDDLE) / (MIDDLE - LEFT)) * (EAVES - PEAK - 6)

const paintOf = (mood: Mood, care: Care): Ramp => (care === 2 ? mood.wallC : care === 1 ? mood.wallD : mood.teal)

function walls(layer: Layer, mood: Mood, care: Care) {
  const paint = paintOf(mood, care)
  layer.fill(LEFT, PEAK, RIGHT, BASE, (x, y) => {
    if (y < eaveAt(x)) return undefined
    const board = Math.floor((x - LEFT) / 9)
    const part = (x - LEFT) % 9
    const seam = part === 8 ? 0.26 : part === 0 ? -0.06 : 0
    const under = Math.max(0, 1 - (y - eaveAt(x)) / 12) * 0.24
    const side = ((x - LEFT) / (RIGHT - LEFT)) * 0.12
    const wood = grain(mood.pale, 0.56 - seam - under - side + (spot(board, 1, 41) - 0.5) * 0.14, y, x, 42)
    // Old paint holds on in patches
    const left = noise(x / 7, y / 11, 43) * 0.6 + noise(x / 23, y / 17, 44) * 0.4
    const covered = care === 2 ? true : care === 1 ? left > 0.36 : left > 0.6
    if (!covered) return wood
    const tone = (care ? 0.7 : 0.46) - seam * 1.1 - under * 1.1 - side + (spot(board, 2, 45) - 0.5) * 0.1 + (noise(x / 3, y / 13, 46) - 0.5) * 0.1
    return pick(paint, tone)
  })
  // A board across, where the loft begins
  layer.rect(LEFT, EAVES - 2, RIGHT - LEFT + 1, 5, (x, y) => (y === EAVES + 2 ? mood.wood[0]! : grain(mood.wood, 0.66, x, y, 47)))
  layer.rect(LEFT, BASE - 14, RIGHT - LEFT + 1, 14, (x, y) => {
    const row = Math.floor((y - BASE + 14) / 7)
    const stone = Math.floor((x + row * 9) / 18)
    return pick(mood.stone, 0.6 + (spot(stone, row, 5) - 0.5) * 0.3 - ((y - BASE + 14) % 7 === 0 || (x + row * 9) % 18 === 0 ? 0.24 : 0))
  })
  if (care === 0) layer.fill(LEFT, BASE - 26, RIGHT, BASE - 8, (x, y) => (noise(x / 9, 2, 48) * 20 > y - BASE + 26 ? undefined : noise(x / 3, y / 3, 49) > 0.5 ? mix(layer.color(x, y), mood.weed[2]!, 0.5) : undefined))
}

function roof(layer: Layer, mood: Mood, care: Care) {
  const tiles = mood.roofB
  const [thick, over] = [15, 12]
  for (const side of [-1, 1]) {
    const reach = MIDDLE - LEFT + over
    layer.fill(MIDDLE - (side < 0 ? reach : 0), 0, MIDDLE + (side > 0 ? reach : 0), EAVES + 20, (x, y) => {
      const out = Math.abs(x - MIDDLE)
      const slope = PEAK + (out / (MIDDLE - LEFT)) * (EAVES - PEAK - 6)
      const v = (y - slope + 6) / thick
      if (v < 0 || v > 1) return undefined
      const row = Math.floor(v * 2.99)
      const shingle = Math.floor((out + (row % 2) * 6) / 12)
      const edge = Math.floor(out + (row % 2) * 6) % 12 === 0
      const luck = spot(shingle, row + (side > 0 ? 7 : 0), 51)
      const gone = care === 0 && luck > 0.82
      if (gone) return pick(mood.wood, 0.14 + (v % 0.33) * 0.4)
      const mended = care === 1 && luck > 0.82
      const lip = (v * 2.99) % 1 > 0.74
      return pick(mended ? mood.pale : tiles, (side < 0 ? 0.78 : 0.52) - (lip ? 0.24 : 0) - (edge ? 0.2 : 0) + (luck - 0.5) * 0.18 + (care === 2 ? 0.08 : 0))
    })
  }
  layer.rect(MIDDLE - 5, PEAK - 9, 11, 6, (x, y) => grain(mood.wood, 0.7 - (x - MIDDLE + 5) * 0.03, y, x, 52))
  if (care) return
  // Sailcloth where the rain came in
  layer.poly([[MIDDLE + 34, EAVES - 54], [MIDDLE + 62, EAVES - 28], [MIDDLE + 55, EAVES - 14], [MIDDLE + 27, EAVES - 40]], (x, y) => pick(mood.cream, 0.6 + Math.sin((x + y) / 5) * 0.12 - (noise(x / 6, y / 6, 53) > 0.7 ? 0.2 : 0)))
  for (const [x, y] of [[MIDDLE + 35, EAVES - 51], [MIDDLE + 59, EAVES - 28], [MIDDLE + 54, EAVES - 17], [MIDDLE + 30, EAVES - 41]] as const) layer.rect(x, y, 2, 2, mood.iron[1]!)
}

function door(layer: Layer, mood: Mood, care: Care) {
  const { x, y, width, height } = DOOR
  layer.rect(x - 4, y - 5, width + 8, height + 5, (px, py) => (care ? pick(mood.cream, 0.66 - (px - x) / 200) : grain(mood.pale, 0.42, py, px, 55)))
  layer.rect(x, y, width, height, (px, py) => {
    const deep = Math.max(0, 1 - Math.hypot((px - MIDDLE) / 34, (py - y - 34) / 40))
    return mix(mood.ink, mood.lamp.glass, care ? deep * (mood.night ? 0.62 : 0.34) : deep * 0.12)
  })
  // The great cog inside
  const [cx, cy, r] = [MIDDLE + 6, y + 33, 19]
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2
    layer.ellipse(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 2.4, 2.4, mood.wood[1]!)
  }
  layer.fill(cx - r, cy - r, cx + r, cy + r, (px, py) => {
    const far = Math.hypot(px - cx, py - cy)
    const spoke = Math.min(...[0, 60, 120].map((turn) => Math.abs((px - cx) * Math.sin((turn * Math.PI) / 180) - (py - cy) * Math.cos((turn * Math.PI) / 180))))
    if (far > r || (far < r - 5 && far > 5 && spoke > 1.6)) return undefined
    return pick(mood.wood, 0.36 - (px + py - cx - cy) / 110)
  })
  layer.rect(x, y + height, width, 1, mood.ink)
  // Two leaves pushed aside on a rail
  layer.rect(x - 20, y - 9, width + 40, 3, mood.iron[1]!)
  layer.rect(x - 20, y - 9, width + 40, 1, mood.iron[3]!)
  for (const left of [x - 19, x + width + 1]) {
    layer.rect(left, y - 6, 18, height + 3, (px, py) => {
      const frame = px === left || px === left + 17 || py < y - 3 || py > y + height - 6 || Math.abs((px - left) * 3.1 - (py - y + 2)) < 2.4
      const ramp = care === 2 ? mood.teal : care === 1 ? mood.teal : mood.wood
      return grain(ramp, (frame ? 0.66 : 0.42) - ((px - left) % 6 === 5 ? 0.14 : 0), py, px, 56)
    })
    layer.rect(left + 8, y - 11, 3, 5, mood.iron[2]!)
  }
}

function windows(layer: Layer, mood: Mood, care: Care) {
  const inks = care ? mood.window : mood.dark
  for (const [i, pane] of PANES.entries()) {
    layer.rect(pane.x - 3, pane.y - 3, pane.width + 6, pane.height + 6, mood.cream[care ? 2 : 1]!)
    sash(layer, pane, inks, mood.cream[care ? 4 : 2]!)
    if (care === 0 && i === 0) for (const [from, to] of [[2, 14], [16, 4]] as const) layer.line([[pane.x - 5, pane.y + from], [pane.x + pane.width + 4, pane.y + to]], (x, y) => grain(mood.pale, 0.6, x, y, 57), 4)
    if (care === 2) flowerbox(layer, mood, pane.x - 4, pane.y + pane.height + 4, pane.width + 8)
  }
  // The round eye under the roof shows the wheel of the house
  layer.ellipse(EYE.x, EYE.y, EYE.r + 3, EYE.r + 3, care ? mood.cream[2]! : mood.wood[1]!)
  layer.ellipse(EYE.x, EYE.y, EYE.r, EYE.r, (x, y) => (x + y < EYE.x + EYE.y ? inks.bright : inks.pane))
  for (const turn of [0, 45, 90, 135]) {
    const [dx, dy] = [Math.cos((turn * Math.PI) / 180) * EYE.r, Math.sin((turn * Math.PI) / 180) * EYE.r]
    layer.line([[EYE.x - dx, EYE.y - dy], [EYE.x + dx, EYE.y + dy]], inks.frame, 1)
  }
  layer.ellipse(EYE.x, EYE.y, 3, 3, care ? mood.gold[3]! : mood.iron[2]!)
}

function flowerbox(layer: Layer, mood: Mood, x: number, y: number, width: number) {
  layer.rect(x, y, width, 6, (px, py) => grain(mood.wood, 0.6, px, py, 9))
  for (let px = x + 1; px < x + width; px += 3) {
    const tall = 3 + spot(px, 1, 4) * 4
    layer.line([[px, y], [px, y - tall]], mood.weed[3]!, 1)
    layer.ellipse(px, y - tall, 1.4, 1.3, mood[px % 2 ? 'coral' : 'gold'][4]!)
  }
}

const NAMES = ['mill-0', 'mill-1', 'mill-2'] as const
const houses = NAMES.map((name, i) => {
  const care = i as Care
  return sprite(name, W, H, [MIDDLE, BASE], (layer, mood) => {
    stack(layer, LEFT + 26, 70, 13, 46, mood.roofA)
    walls(layer, mood, care)
    door(layer, mood, care)
    windows(layer, mood, care)
    roof(layer, mood, care)
  }, {
    panes: [...PANES, { x: EYE.x - 9, y: EYE.y - 9, width: 18, height: 18 }].flatMap(({ x, y, width, height }): Point[] => [[x - MIDDLE, y - BASE], [width, height]]),
    door: [[0, -30]], stack: [[LEFT + 32 - MIDDLE, 22 - BASE]], peak: [[0, PEAK - 9 - BASE]],
  })
})

// Where the old songs are sung. The foot is under its outer post
const beams = ([['wide', 208, 96], ['tall', 112, 90]] as const).flatMap(([name, length, high]) => [false, true].map((dressed) =>
  sprite(`beam-${name}-${dressed ? 'dressed' : 'bare'}`, length + 20, high + 34, [length + 4, high + 30], (layer, mood) => {
    const [y, post] = [30, length + 4]
    const wood = dressed ? mood.wood : mood.pale
    layer.rect(post - 4, y + 4, 9, high - 4, (px, py) => grain(wood, 0.86 - ((px - post + 4) / 9) * 0.66 - (py > high + 22 ? 0.16 : 0), py, px, 61))
    layer.line([[post - 30, y + 8], [post - 2, y + 40]], wood[0]!, 7)
    layer.line([[post - 30, y + 7], [post - 2, y + 39]], (px, py) => grain(wood, 0.56, px + py, px - py, 62), 5)
    layer.rect(2, y, length + 14, 10, (px, py) => grain(wood, 0.86 - (py - y) * 0.055 - (py === y + 9 ? 0.3 : 0), px, py, 63))
    layer.rect(length + 13, y, 3, 10, wood.at(-1)!)
    for (const x of [post - 5, 14]) layer.rect(x, y - 1, 3, 12, mood.iron[2]!)
    // Hoist
    layer.ellipse(post - 48, y + 15, 5, 5, mood.iron[1]!)
    layer.ellipse(post - 48, y + 15, 3, 3, mood.iron[3]!)
    layer.rect(post - 49, y + 9, 3, 4, mood.iron[2]!)
    if (dressed) carpet(layer, mood, y, length)
    else cobweb(layer, mood, post - 5, y + 10)
  })))

function carpet(layer: Layer, mood: Mood, y: number, length: number) {
  for (let i = 0; i < Math.floor(length / 50); i++) {
    const [x, ramp] = [length - 40 - i * 50, [mood.coral, mood.teal, mood.plum, mood.gold][i % 4]!]
    layer.fill(x, y - 2, x + 33, y + 17, (px, py) => {
      const v = (py - y + 2) / 19
      const drop = 15 + Math.sin(px / 4) * 1.6
      if (py > y + drop) return undefined
      if (py > y + drop - 2) return px % 2 ? mood.gold[3]! : undefined
      const band = v > 0.5 && v < 0.62
      const star = Math.abs(((px - x) % 11) - 5) + Math.abs(py - y - 5) < 3
      return pick(band || star ? mood.cream : ramp, (py < y + 1 ? 0.86 : 0.58) - v * 0.2 + ((px + py) % 2 ? 0.05 : 0))
    })
  }
}
function cobweb(layer: Layer, mood: Mood, x: number, y: number) {
  const ink = mix(mood.pale[4]!, mood.shade, 0.3)
  for (const [dx, dy] of [[-22, 1], [-17, 10], [-7, 16], [0, 20]] as const) layer.line([[x, y], [x + dx, y + dy]], ink)
  for (const share of [0.4, 0.72]) layer.line(curve([[x - 22 * share, y + share], [x - 13 * share, y + 8 * share], [x - 6 * share, y + 12 * share], [x, y + 20 * share]], 5), ink)
}

// Holds the axle, once behind the wheel and once before it
const trestles = ([['wide', 62], ['tall', 40]] as const).flatMap(([name, high]) => [true, false].map((back) =>
  sprite(`trestle-${name}-${back ? 'back' : 'front'}`, high * 1.5 + 24, high + 16, [high * 0.75 + 12, 10], (layer, mood) => {
    const [cx, cy, half] = [high * 0.75 + 12, 10, high * 0.56]
    const wood = back ? mood.wood.slice(0, 5) : mood.wood
    for (const side of [-1, 1]) {
      layer.line([[cx, cy], [cx + side * half, cy + high]], wood[0]!, back ? 6 : 8)
      layer.line([[cx - 0.6, cy - 0.6], [cx + side * half - 0.6, cy + high]], (x, y) => grain(wood, side < 0 ? 0.72 : 0.5, y, x, 65 + side), back ? 4 : 6)
    }
    if (back) return
    const bar = cy + high * 0.62
    layer.rect(cx - half * 0.86, bar, half * 1.72, 6, (x, y) => grain(wood, 0.74 - (y - bar) * 0.09, x, y, 67))
    for (const side of [-1, 1]) layer.rect(cx + side * half * 0.62 - 1, bar + 1, 3, 3, mood.iron[3]!)
    cord(layer, [[cx - 5, cy + 6], [cx, cy + 9], [cx + 6, cy + 6]], mood.sand, 2)
    layer.ellipse(cx, cy, 8, 8, mood.iron[0]!)
    layer.ellipse(cx, cy, 7, 7, (x, y) => pick(mood.iron, 0.86 - (x + y - cx - cy + 9) * 0.045))
    layer.ellipse(cx, cy, 3, 3, mood.gold[2]!)
    layer.dot(cx - 1, cy - 1, mood.gold[4]!)
  })))

export const HOUSE = [...houses, ...beams, ...trestles]
