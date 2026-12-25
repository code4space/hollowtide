import { hex, type RGB } from '../../kit/color.ts'
import { random } from './chance.ts'
import { mix, pick, type Ramp } from './color.ts'
import { curve, type Layer, placed, type Point } from './layer.ts'

export interface WindowInks { frame: RGB; pane: RGB; bright: RGB }
// One small sash window
function sash(layer: Layer, x: number, y: number, width: number, height: number, { frame, pane, bright }: WindowInks) {
  layer.rect(x - 1, y - 1, width + 2, height + 2, frame)
  layer.rect(x, y, width, height, pane)
  layer.rect(x, y, Math.ceil(width / 2), Math.ceil(height / 2), bright)
  if (width >= 4) layer.rect(x + Math.floor(width / 2), y, 1, height, frame)
  layer.rect(x - 1, y + height + 1, width + 2, 1, mix(frame, bright, 0.3))
}

interface HouseLook {
  x: number; base: number; width: number; height: number; front?: number; roof?: number; flip?: boolean
  walls: Ramp; tiles: Ramp; windows: WindowInks; dark?: WindowInks; seed: string; planks?: boolean; door?: RGB; storeys?: number; gap?: number; pane?: number
}
// Gable end towards us, long side falling away
export function house(layer: Layer, { x, base, width, height, front = 0.52, roof = 0.5, flip = false, walls, tiles, windows, dark = windows, seed, planks = true, door, storeys = 1, gap = 9, pane: wide = 4 }: HouseLook) {
  const next = random(seed)
  const gable = Math.round(width * front)
  const side = width - gable
  const peak = Math.round(gable * roof)
  const top = base - height
  const at = (px: number, py: number): Point => [flip ? x + width - px : x + px, py]
  const [face, turned] = flip ? [0.52, 0.78] : [0.74, 0.34]
  const wall = (tone: number) => (px: number, py: number) => pick(walls, tone - (planks && (py - top) % 3 === 0 ? 0.17 : 0) - (py > base - 3 ? 0.12 : 0) + (Math.floor((px + py * 7) / 9) % 5 === 0 ? 0.06 : 0))
  layer.poly([at(gable, base), at(gable, top), at(width, top), at(width, base)], wall(turned))
  layer.poly([at(0, base), at(0, top), at(gable / 2, top - peak), at(gable, top), at(gable, base)], wall(face))
  // Shade under the eaves
  layer.poly([at(gable, top), at(width, top), at(width, top + 2), at(gable, top + 2)], pick(walls, turned - 0.22))
  const over = 2
  const slope = (px: number, py: number) => {
    const row = Math.floor((py - (top - peak)) / 2)
    return pick(tiles, (flip ? 0.82 : 0.52) - (row % 2) * 0.16 + ((px * 3 + row * 5) % 7 === 0 ? 0.14 : 0))
  }
  layer.poly([at(gable / 2, top - peak - 1), at(width - gable / 2 + 1 + over, top - peak - 1), at(width + over, top + 1), at(gable, top + 1)], slope)
  layer.line([at(-over, top + 1.5), at(gable / 2, top - peak - 1), at(gable + 1, top + 1.5)], pick(tiles, flip ? 0.5 : 0.92), 2)
  layer.line([at(gable / 2, top - peak - 2), at(width - gable / 2 + over, top - peak - 2)], pick(tiles, 0.95))
  const light = () => (next() < 0.72 ? windows : dark)
  const storey = height / storeys
  for (let floor = 0; floor < storeys; floor++) {
    const sill = Math.round(top + floor * storey + storey * 0.3)
    const tall = Math.max(3, Math.min(wide + 2, Math.round(storey * 0.38)))
    const isDoor = door && floor === storeys - 1
    const count = Math.max(1, Math.floor((gable - 3) / gap))
    for (let i = 0; i < count; i++) {
      const wx = ((i + (isDoor && count === 1 ? 0.22 : 0.5)) / count) * gable - wide / 2
      const [px] = at(wx + (flip ? wide : 0), 0)
      if (!isDoor || i !== count - 1 || count === 1) sash(layer, px, sill, isDoor && count === 1 ? 3 : wide, tall, light())
    }
    if (isDoor) {
      const [px] = at(gable * 0.72 + (flip ? 3 : -2), 0)
      layer.rect(px - 1, base - 9, 7, 9, pick(walls, 0.12))
      layer.rect(px, base - 8, 5, 8, door)
      layer.dot(px + 3, base - 4, windows.bright)
    }
    for (let i = 0; i < Math.floor((side - 2) / (gap - 1)); i++) {
      const [px] = at(gable + gap / 2 + i * (gap - 1) + (flip ? wide - 1 : 0), 0)
      sash(layer, px, sill, wide - 1, tall, light())
    }
  }
}

export function chimney(layer: Layer, x: number, y: number, width: number, height: number, bricks: Ramp) {
  layer.rect(x, y - height, width, height, (px, py) => pick(bricks, 0.8 - ((px - x) / width) * 0.5 - ((py + Math.floor(px / 2)) % 3 === 0 ? 0.18 : 0)))
  layer.rect(x - 1, y - height - 1, width + 2, 2, pick(bricks, 0.9))
}

export interface LampInks { iron: RGB; glass: RGB; core: RGB }
export function lamp(layer: Layer, x: number, y: number, height: number, { iron, glass, core }: LampInks, arm = 0) {
  layer.rect(x, y - height, 1 + (height > 34 ? 1 : 0), height, iron)
  layer.rect(x - 1, y - 2, 3 + (height > 34 ? 1 : 0), 2, iron)
  const [lx, ly] = [x + arm, y - height + (arm ? 3 : -5)]
  if (arm) layer.line(curve([[x, y - height + 4], [x + arm * 0.4, y - height - 1], [x + arm, y - height]], 6), iron)
  lantern(layer, lx, ly, { iron, glass, core })
  return [lx, ly + 2] as const
}
export function lantern(layer: Layer, x: number, y: number, { iron, glass, core }: LampInks) {
  layer.sprite(['..i..', '.iii.', 'iggGi', 'igcgi', 'iccgi', '.iii.'], { i: iron, g: glass, G: mix(glass, iron, 0.25), c: core }, Math.round(x) - 2, Math.round(y))
}

interface BoatLook { x: number; y: number; length: number; turn?: number; flip?: boolean; hull: Ramp; trim: RGB; inside: RGB; mast?: number; sail?: Ramp; stripe?: RGB; cabin?: Ramp; window?: RGB }
// Side view, keel on the ground
export function boat(layer: Layer, { x, y, length: L, turn = 0, flip = false, hull, trim, inside, mast = 0, sail, stripe, cabin, window }: BoatLook) {
  const at = placed(x, y, { turn, flip })
  const D = L * 0.26
  const sheer = curve([[-L * 0.5, -D * 1.12], [-L * 0.2, -D * 0.82], [L * 0.18, -D * 0.86], [L * 0.54, -D * 1.38]], 8)
  const keel = curve([[L * 0.54, -D * 1.38], [L * 0.42, -D * 0.4], [L * 0.24, 0], [-L * 0.28, 0], [-L * 0.45, -D * 0.4], [-L * 0.5, -D * 1.12]], 8)
  if (mast) {
    layer.line([at(L * 0.06, -D * 0.6), at(L * 0.06, -mast)], hull[0]!, Math.max(1.5, L / 26))
    layer.line([at(L * 0.06, -mast * 0.96), at(L * 0.52, -D * 1.35)], hull[1]!)
    layer.line([at(L * 0.06, -mast * 0.96), at(-L * 0.48, -D * 1.1)], hull[1]!)
    if (sail) {
      const [foot, head] = [-D * 1.55, -mast * 0.86]
      layer.poly([at(L * 0.04, head), at(-L * 0.36, foot - mast * 0.12), at(-L * 0.38, foot), at(L * 0.04, foot)], (px, py) => pick(sail, 0.78 - ((px + py * 2) % 9 < 2 ? 0.3 : 0)))
      layer.line([at(L * 0.08, foot), at(-L * 0.42, foot + 1)], hull[1]!, 1.5)
    }
  }
  if (cabin) {
    const [cx, cw, ch] = [-L * 0.16, L * 0.26, D * 1.15]
    layer.poly([at(cx - cw / 2, -D * 0.8), at(cx - cw / 2, -D * 0.8 - ch), at(cx + cw / 2, -D * 0.8 - ch), at(cx + cw / 2, -D * 0.8)], pick(cabin, 0.65))
    layer.poly([at(cx - cw / 2 - 2, -D * 0.8 - ch), at(cx - cw / 2, -D * 0.8 - ch - 3), at(cx + cw / 2 + 2, -D * 0.8 - ch - 3), at(cx + cw / 2 + 2, -D * 0.8 - ch)], pick(cabin, 0.95))
    if (window) layer.poly([at(cx, -D * 1.2), at(cx, -D * 1.55), at(cx + cw * 0.34, -D * 1.55), at(cx + cw * 0.34, -D * 1.2)], window)
  }
  layer.poly([...sheer.map(([px, py]) => at(px, py)), at(L * 0.3, -D * 1.2), at(-L * 0.3, -D * 1.1)], inside)
  const outline = [...sheer, ...keel]
  // Planks follow the sheer
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  layer.poly(outline.map(([px, py]) => at(px, py)), (px, py) => {
    const [dx, dy] = [px - x, py - y]
    const along = ((dx * cos + dy * sin) * (flip ? -1 : 1)) / L
    const up = (dx * sin - dy * cos) / D - Math.max(0, along) ** 2 * 1.2
    if (stripe && up > 0.62 && up < 0.8) return stripe
    const plank = Math.floor(up * 4.2)
    const seam = up * 4.2 - plank < 0.24
    return pick(hull, 0.3 + up * 0.5 - (flip ? -along : along) * 0.3 - (seam ? 0.2 : 0) + ((plank * 37 + Math.floor(along * 6)) % 4 === 0 ? 0.08 : 0))
  })
  layer.line(sheer.map(([px, py]) => at(px, py)), trim, L > 40 ? 2 : 1)
  return at
}

export function post(layer: Layer, x: number, top: number, bottom: number, wood: Ramp, width = 3) {
  layer.rect(x, top, width, bottom - top, (px, py) => pick(wood, 0.85 - ((px - x) / Math.max(1, width - 1)) * 0.6 - (py > bottom - 5 ? 0.18 : 0) - ((py * 7) % 11 === 0 ? 0.14 : 0)))
  layer.rect(x, top, width, 1, wood.at(-1)!)
}

export function rope(layer: Layer, from: Point, to: Point, sag: number, ink: RGB, width = 1) {
  const path = curve([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag], to], 16)
  layer.line(path, ink, width)
  return path
}

export function bunting(layer: Layer, from: Point, to: Point, sag: number, line: RGB, flags: readonly Ramp[], size = 5, step = 8) {
  const path = rope(layer, from, to, sag, line)
  let [walked, count] = [0, 0]
  path.slice(1).forEach(([x, y], i) => {
    walked += Math.hypot(x - path[i]![0], y - path[i]![1])
    if (walked < step) return
    walked -= step
    const flag = flags[count++ % flags.length]!
    for (let row = 0; row < size; row++) {
      const half = ((size - row) / size) * (size * 0.42)
      for (let dx = -Math.floor(half); dx <= Math.floor(half); dx++) layer.dot(x + dx + (row > size / 2 ? 1 : 0), y + 1 + row, dx <= 0 ? flag.at(-1)! : flag[0]!)
    }
  })
}

// Moth's tower: too tall, too thin, mended many times
export function tower(layer: Layer, x: number, base: number, height: number, stone: Ramp, light: RGB) {
  const w = height * 0.17
  const at = (u: number, v: number): Point => [x + u * w, base - v * height]
  const wall = (px: number, py: number) => pick(stone, 0.78 - ((px - x) / w + 0.6) * 0.5 - (Math.floor(py / 2) % 4 === 0 ? 0.12 : 0))
  layer.poly([at(-0.78, 0), at(-0.5, 0.2), at(-0.42, 0.66), at(0.42, 0.66), at(0.5, 0.2), at(0.78, 0)], wall)
  layer.poly([at(-0.66, 0.66), at(-0.66, 0.72), at(0.66, 0.72), at(0.66, 0.66)], pick(stone, 0.9))
  layer.poly([at(-0.32, 0.72), at(-0.3, 0.86), at(0.36, 0.86), at(0.34, 0.72)], wall)
  layer.poly([at(-0.62, 0.86), at(0.08, 1.02), at(0.66, 0.86)], pick(stone, 0.3))
  layer.poly([at(-0.62, 0.86), at(0.08, 1.02), at(-0.05, 0.86)], pick(stone, 0.55))
  layer.line([at(0.08, 1.02), at(0.08, 1.12)], pick(stone, 0.2))
  // Leaning side turret
  layer.poly([at(0.4, 0.4), at(0.86, 0.46), at(0.86, 0.58), at(0.4, 0.58)], wall)
  layer.poly([at(0.34, 0.58), at(0.66, 0.68), at(0.98, 0.58)], pick(stone, 0.25))
  for (const [u, v] of [[0, 0.79], [-0.1, 0.54], [0.12, 0.38], [-0.12, 0.22], [0.62, 0.52]] as const) layer.rect(...at(u, v), Math.max(1, Math.round(height / 44)), Math.max(1, Math.round(height / 26)), light)
}

const INK = '#2a1f3f'
interface FigureInks { coat: Ramp; hair: RGB; skin: RGB; scarf: RGB; leg: RGB }
// The drifter from behind, coat moving
export function drifter(layer: Layer, x: number, y: number, { coat, hair, skin, scarf, leg }: FigureInks) {
  layer.sprite([
    '....hhh...', '...hhhhh..', '...hhhhs..', '...hhhss..', '..rrrrr...', '.rrrrcCb..', '.r.cccCbb.', '...cccCbb.', '..ccccCbb.', '..ccccCb..', '..ccccCCb.', '.ccccccCb.', '.ccccccCbb', '..l..l..b.', '..l..l....', '..ll.ll...',
  ], { h: hair, s: skin, r: scarf, c: coat[2]!, C: coat[1]!, b: coat[0]!, l: leg }, Math.round(x), Math.round(y) - 15)
}
// A small companion with a shell hood
export function companion(layer: Layer, x: number, y: number, fur: Ramp, shell: Ramp) {
  layer.sprite([
    '.....a......', '....aA......', '....aAb.....', '...aAaAb....', '..oaAaAbo...', '..offFFFo...', '...ffFFt....', '..fffFFFt...', '..ffffFFt.tt', '..fffFFFt.t.', '..ffFFFFttt.', '...ff.FFt...',
  ], { a: shell.at(-1)!, A: shell[1]!, b: shell[0]!, o: hex('#f2a65a'), f: fur[2]!, F: fur[1]!, t: fur[0]! }, Math.round(x) - 1, Math.round(y) - 11)
}
export const gull = (layer: Layer, x: number, y: number, body: RGB, tip: RGB) => layer.sprite(['b...b', '.b.b.', '..t..'], { b: body, t: tip }, x, y)
export const perched = (layer: Layer, x: number, y: number, body: RGB, wing: RGB, beak = hex('#f2a24a')) =>
  layer.sprite(['.bb...', 'obib..', '.bbbb.', '.bwwww', '..bww.', '..o...'], { b: body, w: wing, o: beak, i: hex(INK) }, x, y - 6)
export function crate(layer: Layer, x: number, y: number, size: number, wood: Ramp) {
  layer.rect(x, y - size, size, size, (px, py) => pick(wood, 0.7 - ((px - x) / size) * 0.2 - ((py - y + size) % 4 === 0 ? 0.25 : 0)))
  layer.line([[x, y - size], [x + size - 1, y - 1]], pick(wood, 0.95))
  layer.rect(x, y - size, size, 1, wood.at(-1)!)
  layer.rect(x, y - size, 1, size, wood.at(-1)!)
  layer.rect(x + size - 1, y - size, 1, size, wood[0]!)
  layer.rect(x, y - 1, size, 1, wood[0]!)
}
export function barrel(layer: Layer, x: number, y: number, width: number, height: number, wood: Ramp, hoop: RGB) {
  layer.fill(x, y - height, x + width - 1, y - 1, (px, py) => {
    const v = (py - y + height) / (height - 1)
    const bulge = Math.sin(v * Math.PI) * 1.2 - 1
    const u = (px - x - width / 2 + 0.5) / (width / 2 + bulge)
    if (Math.abs(u) > 1) return undefined
    if (Math.abs(v - 0.2) < 0.06 || Math.abs(v - 0.8) < 0.06) return mix(hoop, wood[0]!, (u + 1) / 3)
    return pick(wood, 0.8 - (u + 1) * 0.32 - ((px - x) % 3 === 2 ? 0.12 : 0))
  })
  layer.rect(x + 1, y - height, width - 2, 1, wood.at(-1)!)
}
