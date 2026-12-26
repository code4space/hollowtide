import { hex, type RGB } from '../kit/color.ts'
import { mix, spread } from '../scenes/kit/color.ts'
import { Layer, type Point } from '../scenes/kit/layer.ts'

// Cloth, and the cell it flies in
const [W, H] = [26, 17]
const [POLE, ROOM] = [4, 3]
export const FLAG = { w: POLE + W + 1, h: H + ROOM * 2 + 1, frames: 8 }
const TAU = Math.PI * 2
const [INK, CREAM, GOLD, SHINE] = ['#1b1433', '#fff2d8', '#f4bf4b', '#fff6cf'].map(hex) as [RGB, RGB, RGB, RGB]
const BRASS = spread(4, '#7a4a18', '#c98a1a', '#ffd35c')
const WOOD = spread(4, '#3c2434', '#7a4a3c', '#b57c50')

type Cloth = (layer: Layer) => void
const field = (layer: Layer, ...colors: string[]) => {
  const ramp = spread(H, ...colors)
  layer.fill(0, 0, W - 1, H - 1, (_, y) => ramp[y]!)
}
const cut = (layer: Layer, gone: (x: number, y: number) => boolean) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (gone(x, y)) layer.set(x, y, [0, 0, 0], 0)
}

export const CLOTHS: Record<string, Cloth> = {
  // Patched, torn, and still looking at you
  harrowhull(layer) {
    field(layer, '#6a50c0', '#4b3a94')
    layer.fill(0, 7, W - 1, 9, CREAM)
    layer.fill(11, 0, 13, H - 1, CREAM)
    layer.ellipse(12, 8, 5.4, 5, INK)
    layer.ellipse(12, 8, 4.4, 4, (x, y) => (Math.hypot(x - 11, y - 7) < 2.4 ? hex('#ffe27a') : hex('#ff9a2e')))
    layer.fill(12, 6, 12, 10, INK)
    const torn = [2, 0, 1, 4, 3, 1, 0, 2, 5, 6, 3, 1, 0, 2, 4, 2, 5]
    cut(layer, (x, y) => x > W - 2 - torn[y]! || (x > 17 && x < 20 && y > 11 && y < 14))
  },
  // Somebody left it on for you
  axolullaby(layer) {
    field(layer, '#2a3570', '#1d2452')
    layer.fill(0, 13, W - 1, H - 1, (x, y) => (y >= 13 + (Math.floor(x / 3) % 2) ? hex('#f7a8bd') : undefined))
    for (const [x, y] of [[3, 3], [10, 10], [22, 9], [14, 2]] as const) layer.dot(x, y, hex('#cfd8ff'))
    layer.ellipse(7, 6.6, 4.4, 4.4, CREAM)
    layer.ellipse(9, 5.6, 3.8, 3.8, hex('#28326b'))
    layer.ellipse(18, 6.6, 4.6, 4.6, hex('#8a6a5e'))
    layer.ellipse(18, 6.6, 3.2, 3.2, hex('#ffd35c'))
    layer.ellipse(18, 6.6, 1.6, 1.6, SHINE)
    layer.fill(17, 1, 18, 2, hex('#f7a8bd'))
  },
  // Do not iron
  fugurnace(layer) {
    field(layer, '#7a1f38', '#b8322e', '#f0702a')
    const flames: Point[] = [[0, 17], [0, 12], [3, 8], [5, 12], [8, 9], [10, 13], [15, 12], [18, 9], [20, 12], [23, 7], [26, 12], [26, 17]]
    layer.poly(flames, hex('#ffb03a'))
    for (let i = 0; i < 10; i++) {
      const [cos, sin] = [Math.cos((i / 10) * TAU), Math.sin((i / 10) * TAU)]
      layer.line([[13 + cos * 4, 8 + sin * 4], [13 + cos * 6.6, 8 + sin * 6.4]], CREAM)
    }
    layer.ellipse(13, 8, 4.8, 4.6, INK)
    layer.ellipse(13, 8, 3.9, 3.7, hex('#9fe8c8'))
    layer.ellipse(13, 8.6, 2.6, 2.4, hex('#ff9a2e'))
    layer.fill(11, 5, 12, 6, hex('#ffffff'))
  },
  // Points at whoever is next
  tempesteel(layer) {
    field(layer, '#1d6f8c', '#17486e')
    layer.fill(0, 0, W - 1, 1, hex('#cdf5ff'))
    layer.fill(0, H - 2, W - 1, H - 1, hex('#cdf5ff'))
    const bolt: Point[] = [[12, 1], [5, 9], [9.4, 9], [6.6, 16], [15.4, 6.6], [10.6, 6.6], [15, 1]]
    layer.poly(bolt.map(([x, y]): Point => [x + 1, y + 0.6]), INK)
    layer.poly(bolt, hex('#ffe14a'))
    cut(layer, (x, y) => x > W - 1 - Math.max(0, 9 - Math.abs(y - (H - 1) / 2) * 1.25))
  },
  // It has been twelve for a while now
  horologgerhead(layer) {
    field(layer, '#3f8a5c', '#2a6248')
    for (let x = -2; x < W; x += 6) layer.line([[x, 0], [x + 3, 8], [x, 16]], hex('#357a52'))
    layer.ellipse(13, 8, 7, 7, INK)
    layer.ellipse(13, 8, 6.2, 6.2, GOLD)
    layer.ellipse(13, 8, 4.8, 4.8, CREAM)
    for (const [x, y] of [[13, 4], [17, 8], [13, 12], [9, 8]] as const) layer.dot(x, y, hex('#9a6a2c'))
    layer.fill(13, 4, 13, 8, INK)
    layer.fill(12, 5, 12, 8, hex('#c2503f'))
  },
}

// Gold thread along every edge the cloth has
function hem(cloth: Layer) {
  const edge: Point[] = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (cloth.has(x, y) && (y === 0 || y === H - 1 || !cloth.has(x + 1, y) || !cloth.has(x, y - 1) || !cloth.has(x, y + 1))) edge.push([x, y])
  edge.forEach(([x, y]) => cloth.dot(x, y, (x + y) % 4 === 0 ? SHINE : GOLD))
}

export function flag(id: string, gilded: boolean): Layer {
  const cloth = new Layer(W, H)
  CLOTHS[id]!(cloth)
  if (gilded) hem(cloth)
  const sheet = new Layer(FLAG.w * FLAG.frames, FLAG.h)
  for (let frame = 0; frame < FLAG.frames; frame++) {
    const cell = new Layer(FLAG.w, FLAG.h)
    const wave = (x: number) => (x / W) * TAU * 1.05 - (frame / FLAG.frames) * TAU
    for (let x = 0; x < W; x++) {
      const swing = Math.round(Math.sin(wave(x)) * 2.2 * Math.min(1, x / 9))
      const slope = Math.cos(wave(x)) * Math.min(1, x / 6)
      // A glint runs along the thread
      const glint = gilded && Math.abs(x - (frame / FLAG.frames) * (W + 8) + 2) < 1.5
      for (let y = 0; y < H; y++) {
        if (!cloth.has(x, y)) continue
        const color = cloth.color(x, y)
        const lit = slope > 0.45 ? mix(color, [255, 255, 255], 0.16) : slope < -0.45 ? mix(color, INK, 0.24) : color
        cell.dot(POLE + x, ROOM + y + swing, glint ? mix(lit, [255, 255, 255], 0.4) : lit)
      }
    }
    cell.outline(INK)
    const pole = gilded ? BRASS : WOOD
    cell.fill(0, 1, 3, FLAG.h - 1, INK)
    cell.fill(1, 2, 1, FLAG.h - 1, pole[3]!)
    cell.fill(2, 2, 2, FLAG.h - 1, pole[1]!)
    cell.fill(1, 1, 2, 2, gilded ? SHINE : GOLD)
    for (let y = 0; y < FLAG.h; y++) for (let x = 0; x < FLAG.w; x++) if (cell.has(x, y)) sheet.dot(frame * FLAG.w + x, y, cell.color(x, y))
  }
  return sheet
}

// Nothing but the place where one will hang
export function empty(): Layer {
  const layer = new Layer(FLAG.w, FLAG.h)
  const line = hex('#fff2d8')
  for (let x = 0; x < W; x += 1) if (x % 4 < 2) { layer.dot(POLE + x, ROOM, line); layer.dot(POLE + x, ROOM + H - 1, line) }
  for (let y = 0; y < H; y += 1) if (y % 4 < 2) layer.dot(POLE + W - 1, ROOM + y, line)
  layer.fill(1, 1, 2, FLAG.h - 1, line)
  return layer
}
