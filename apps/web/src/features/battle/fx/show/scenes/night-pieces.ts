import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { ease, luck, mix, range, span, type Kit, type Layer } from '../kit'

// Set pieces of the night scenes. Others may borrow them

const TURN = Math.PI * 2
// Not over the edge of the stage
export const inside = (s: Kit, x: number, half: number) => (s.width < half * 2 ? s.width / 2 : Math.max(half, Math.min(s.width - half, x)))
// Beside the caster, never behind it. Room is half of what is put there
export const clearOf = ({ me, ahead }: Kit, x: number, room: number) => {
  const edge = me.x + ahead * (me.w / 2 + room)
  return ahead > 0 ? Math.max(x, edge) : Math.min(x, edge)
}
export interface Light extends Point { radius: number }

// Covers everybody. Light cuts soft holes into it
export function darkness(b: Brush, alpha: number, lights: readonly Light[] = [], color = '#07050f') {
  b.wash(color, alpha)
  const before = b.ctx.globalCompositeOperation
  b.ctx.globalCompositeOperation = 'destination-out'
  for (const { x, y, radius } of lights) for (const share of [1, 0.84, 0.66]) b.disc(x, y, radius * share, '#000000', share < 0.7 ? 1 : 0.42)
  b.ctx.globalCompositeOperation = before
}

// A tongue of fire, its foot on the spot
export function flame(b: Brush, { x, y }: Point, tall: number, seconds: number, { colors = ['#ff7a2a', '#ffd84a', '#fffbe0'], lean = 0, seed = 0 }: { colors?: readonly string[]; lean?: number; seed?: number } = {}) {
  if (tall < 2) return
  const sway = Math.sin(seconds * 19 + seed) * 0.09 + Math.sin(seconds * 31 + seed) * 0.05
  colors.forEach((color, i) => {
    const size = tall * [1, 0.7, 0.4][i]!
    const side = (way: number) => range(9).map((step) => {
      const up = step / 8
      const half = Math.sin(Math.PI * up ** 0.58) * size * 0.27 * (1 - up * 0.3)
      return { x: x + way * half + (sway + lean) * size * up ** 1.6, y: y - up * size }
    })
    b.poly([...side(-1), ...side(1).reverse()], color)
  })
}

// A cloud with round lumps
export function blob(b: Brush, { x, y }: Point, radius: number, color: string, { seed = 0, lumps = 9, alpha = 1, squash = 1 }: { seed?: number; lumps?: number; alpha?: number; squash?: number } = {}) {
  if (radius < 1) return
  const points = lumps * 8
  b.poly(range(points).map((i) => {
    const lump = Math.floor(i / 8)
    const angle = ((i + seed * 3) / points) * TURN
    const reach = radius * (0.76 + 0.24 * Math.sin(((i % 8) / 8) * Math.PI) ** 0.6) * (0.9 + 0.1 * luck(lump + seed))
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach * squash }
  }), color, alpha)
}

// Swells, then opens from its middle and is gone
export function explosion(s: Kit, from: number, at: Point, { reach = 90, lasts = 0.5, colors = ['#4a1c2e', '#c4321a', '#ff7a2a', '#ffd84a', '#fffbe0'], layer = 'front' }: { reach?: number; lasts?: number; colors?: readonly string[]; layer?: Layer } = {}) {
  s.paint(from, lasts, (b, k, t) => {
    const grown = ease.out(span(k, 0, 0.4)) * reach
    const beat = Math.floor(t * 12)
    colors.forEach((color, i) => blob(b, { x: at.x, y: at.y - k * reach * 0.1 * i }, grown * (1 - i * 0.17), color, { seed: i * 7 + beat, lumps: 11 - i }))
    // Light specks inside the fire
    range(14).forEach((i) => b.disc(at.x + (luck(i + beat) - 0.5) * grown * 1.3, at.y + (luck(i + beat + 40) - 0.5) * grown * 1.3, 2 + luck(i) * 4, colors[3 - (i % 2)]!))
    const open = ease.both(span(k, 0.42, 1))
    if (!open) return
    const before = b.ctx.globalCompositeOperation
    b.ctx.globalCompositeOperation = 'destination-out'
    blob(b, at, grown * open * 1.34, '#000000', { seed: beat, lumps: 8 })
    b.ctx.globalCompositeOperation = before
  }, layer)
}

// Part of a half circle, as a band. From and to run from left to right
export function arch(b: Brush, { x, y }: Point, radius: number, thick: number, color: string, { alpha = 1, from = 0, to = 1 }: { alpha?: number; from?: number; to?: number } = {}) {
  if (to - from < 0.01) return
  const edge = (reach: number) => range(25).map((i) => {
    const angle = Math.PI * (1 + mix(from, to, i / 24))
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach }
  })
  b.poly([...edge(radius), ...edge(Math.max(0, radius - thick)).reverse()], color, alpha)
}

// The near or the far half of a ring around something
export function halfHoop(b: Brush, { x, y }: Point, radius: number, color: string, { thick = 2, alpha = 1, squash = 0.3, near = true }: { thick?: number; alpha?: number; squash?: number; near?: boolean } = {}) {
  b.stroke(range(15).map((i) => {
    const angle = (i / 14) * Math.PI
    return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius * squash * (near ? 1 : -1) }
  }), color, thick, thick, alpha)
}

// Two eyes and nothing else. Size is the width of one
export function eyes(b: Brush, { x, y }: Point, size: number, { open = 1, color = '#ffb02e', core = '#fff0b8', alpha = 1 }: { open?: number; color?: string; core?: string; alpha?: number } = {}) {
  if (open < 0.05) return
  for (const way of [-1, 1]) {
    const spot = (along: number, up: number) => ({ x: x + way * size * (0.34 + along), y: y - up * size * open })
    b.poly([spot(0, -0.16), spot(0.3, 0.2), spot(1, 0.52), spot(0.86, 0.02), spot(0.42, -0.26)], color, alpha)
    b.poly([spot(0.3, 0.06), spot(0.52, 0.22), spot(0.72, 0.2), spot(0.56, -0.1)], core, alpha)
    b.poly([spot(0.47, 0.24), spot(0.56, 0.28), spot(0.58, -0.12), spot(0.5, -0.18)], '#07050f', alpha)
  }
}
