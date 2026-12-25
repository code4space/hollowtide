import type { RGB } from '../../kit/color.ts'
import { random, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import type { Layer, Point } from '../kit/layer.ts'
import type { WindowInks } from '../kit/built.ts'

export interface Pane { x: number; y: number; width: number; height: number }

export function sash(layer: Layer, { x, y, width, height }: Pane, { frame, pane, bright }: WindowInks, trim: RGB) {
  layer.rect(x - 1, y - 1, width + 2, height + 2, frame)
  layer.rect(x, y, width, height, pane)
  layer.rect(x, y, Math.ceil(width / 2), Math.ceil(height / 2), bright)
  if (width >= 4) layer.rect(x + Math.floor(width / 2), y, 1, height, frame)
  if (height >= 7) layer.rect(x, y + Math.floor(height / 2), width, 1, frame)
  layer.rect(x - 2, y + height + 1, width + 4, 1, trim)
}

interface Look {
  x: number; base: number; width: number; height: number; walls: Ramp; tiles: Ramp; seed: string
  windows: WindowInks; trim: Ramp; front?: number; pitch?: number; flip?: boolean; storeys?: number; door?: RGB; shutters?: Ramp; gap?: number; pane?: number
}

// Gable towards us, long side falling away. Returns its windows.
export function cottage(layer: Layer, look: Look): Pane[] {
  const { x, base, width, height, walls, tiles, seed, windows, trim, front = 0.54, pitch = 0.52, flip = false, storeys = 1, door, shutters, gap = 11, pane = 4 } = look
  const next = random(seed)
  const luck = Math.floor(next() * 999)
  const gable = Math.round(width * front)
  const peak = Math.round(gable * pitch)
  const top = base - height
  const at = (px: number, py: number): Point => [flip ? x + width - px : x + px, py]
  const [face, turned] = flip ? [0.56, 0.82] : [0.8, 0.36]
  const panes: Pane[] = []
  const wall = (tone: number) => (px: number, py: number) => {
    const row = Math.floor((py - top) / 3)
    const seam = (py - top) % 3 === 0
    return pick(walls, tone - (seam ? 0.15 : 0) - (py > base - 3 ? 0.16 : 0) + (spot(Math.floor(px / 8) + row * 7, row, luck) - 0.5) * 0.12)
  }
  layer.poly([at(gable, base), at(gable, top), at(width, top), at(width, base)], wall(turned))
  layer.poly([at(0, base), at(0, top), at(gable / 2, top - peak), at(gable, top), at(gable, base)], wall(face))
  for (let y = top; y < base; y++) layer.dot(at(gable, 0)[0], y, pick(walls, Math.max(face, turned) + 0.1))
  layer.poly([at(gable, top), at(width, top), at(width, top + 3), at(gable, top + 3)], pick(walls, turned - 0.26))
  const slope = (px: number, py: number) => {
    const row = Math.floor((py - (top - peak)) / 3)
    const tile = Math.floor((px + (row % 2) * 2) / 4)
    const lip = (py - (top - peak)) % 3 === 2
    return pick(tiles, (flip ? 0.8 : 0.52) - (lip ? 0.18 : 0) + (spot(tile, row, luck) - 0.5) * 0.24)
  }
  const over = 3
  layer.poly([at(gable / 2, top - peak - 2), at(width - gable / 2 + 1 + over, top - peak - 2), at(width + over, top + 2), at(gable, top + 2)], slope)
  layer.line([at(gable + 1, top + 2), at(width + over, top + 2)], pick(tiles, 0.05))
  // Barge boards and ridge
  layer.line([at(-over, top + 2.5), at(gable / 2, top - peak - 1), at(gable + 2, top + 2.5)], pick(tiles, 0.12), 3)
  layer.line([at(-over, top + 1.5), at(gable / 2, top - peak - 2), at(gable + 1, top + 1.5)], pick(tiles, flip ? 0.6 : 0.95), 2)
  layer.line([at(gable / 2, top - peak - 3), at(width - gable / 2 + over, top - peak - 3)], tiles.at(-1)!)

  const open = (px: number, py: number, w: number, h: number, dressed: boolean) => {
    const spotted = { x: Math.round(px), y: Math.round(py), width: w, height: h }
    if (dressed && shutters) for (const side of [-1, 1]) layer.rect(spotted.x + (side < 0 ? -4 : w + 1), spotted.y - 1, 3, h + 2, (_qx, qy) => pick(shutters, qy % 2 ? 0.7 : 0.4))
    sash(layer, spotted, windows, trim.at(-2)!)
    panes.push(spotted)
  }
  const storey = height / storeys
  for (let floor = 0; floor < storeys; floor++) {
    const sill = top + floor * storey + storey * 0.28
    const tall = Math.max(4, Math.min(pane + 3, Math.round(storey * 0.42)))
    const atDoor = door && floor === storeys - 1
    const count = Math.max(1, Math.floor((gable - 2) / gap))
    for (let i = 0; i < count; i++) {
      if (atDoor && i === count - 1) continue
      open(at(((i + 0.5) / count) * gable + (flip ? pane / 2 : -pane / 2), 0)[0], sill, pane, tall, true)
    }
    if (atDoor) {
      const [px] = at(gable * (count === 1 ? 0.5 : 0.76) + (flip ? 4 : -3), 0)
      layer.rect(px - 1, base - 13, 9, 13, pick(walls, 0.05))
      layer.rect(px, base - 12, 7, 12, (qx) => (qx % 3 === 0 ? mix(door, trim[0]!, 0.35) : door))
      layer.dot(px + 5, base - 6, trim.at(-1)!)
      layer.rect(px - 2, base - 1, 11, 1, trim[2]!)
    }
    for (let i = 0; i < Math.floor((width - gable - 3) / (gap - 1)); i++) open(at(gable + gap / 2 + 1 + i * (gap - 1) + (flip ? pane - 1 : 0), 0)[0], sill, pane - 1, tall, false)
  }
  if (pitch * gable > 9) open(at(gable / 2 + (flip ? 2 : -1), 0)[0], top - peak * 0.45, 3, 3, false)
  return panes
}

export function stack(layer: Layer, x: number, y: number, width: number, height: number, bricks: Ramp) {
  layer.rect(x, y - height, width, height, (px, py) => pick(bricks, 0.8 - ((px - x) / width) * 0.55 - ((py + Math.floor((px + (Math.floor(py / 3) % 2) * 2) / 4)) % 3 === 0 ? 0.18 : 0)))
  layer.rect(x - 1, y - height - 1, width + 2, 2, bricks.at(-1)!)
  layer.rect(x - 1, y - height + 1, width + 2, 1, bricks[0]!)
}
