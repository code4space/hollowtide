import type { Point } from '../elements'
import type { Brush } from './brush'
import { between, ease, luck, mix, range, span, type Kit, type Layer } from './kit'

// Set pieces that many scenes share. Seconds count from the start of the phase

const TURN = Math.PI * 2
interface Shape { colors?: readonly [string, string, string]; layer?: Layer }

// Rings along the ground
export function shock(s: Kit, from: number, at: Point & { feet?: number }, { reach = 110, rings = 2, lasts = 0.5, color = s.colors[1], squash = 0.26, layer = 'back' }: { reach?: number; rings?: number; lasts?: number; color?: string; squash?: number; layer?: Layer } = {}) {
  range(rings).forEach((i) => s.paint(from + i * 0.09, lasts, (b, k) => b.hoop(at.x, at.feet ?? at.y, 6 + ease.out(k) * reach, color, 1 + Math.round(4 * (1 - k)), 1 - k, squash), layer))
}

// Water thrown up around a spot, with foam on every tip
export function splash(s: Kit, from: number, at: Point & { feet: number }, { wide = 60, tall = 70, lasts = 0.62, colors = s.colors, layer = 'front' }: { wide?: number; tall?: number; lasts?: number } & Shape = {}) {
  const tips = Math.max(5, Math.round(wide / 9) | 1)
  const crown = (b: Brush, k: number, share: number, color: string, alpha: number) => {
    const up = Math.sin(Math.min(1, k * 1.08) * Math.PI) ** 0.7
    const out = wide * share * (0.62 + 0.5 * ease.out(k))
    const edge = range(tips * 2 + 1).map((i) => {
      const along = (i / (tips * 2)) * 2 - 1
      const high = i % 2 ? 0.72 + luck(i) * 0.5 : 0.34 + luck(i) * 0.14
      // Leans out, and is lowest at both ends
      return { x: at.x + along * out * (1 + up * high * 0.3), y: at.feet - up * tall * share * high * (1 - Math.abs(along) ** 3) ** 0.6 }
    })
    const base = range(9).map((i) => ({ x: at.x + Math.cos((i / 8) * Math.PI) * out, y: at.feet + Math.sin((i / 8) * Math.PI) * out * 0.2 }))
    b.poly([...edge, ...base], color, alpha)
    edge.forEach(({ x, y }, i) => i % 2 && b.disc(x, y, 2 + luck(i) * 2, colors[1], alpha))
  }
  s.paint(from, lasts, (b, k) => {
    const alpha = 1 - span(k, 0.72, 1)
    crown(b, k, 1, colors[2], alpha)
    crown(b, Math.min(1, k * 1.05), 0.76, colors[0], alpha)
    crown(b, Math.min(1, k * 1.12), 0.46, colors[1], alpha * 0.8)
  }, layer)
  range(tips * 2).forEach((i) => s.paint(from + luck(i) * 0.08, lasts, (b, k) => {
    const way = (i / (tips * 2)) * 2 - 1
    const y = at.feet - Math.sin(k * Math.PI) * tall * (0.8 + luck(i + 5) * 0.7)
    if (y < at.feet) b.rect(at.x + way * wide * (0.5 + k * 1.1), y, 2 + (i % 2), 3, i % 2 ? colors[1] : colors[0])
  }, layer))
}

// A strip of water across the stage. Level says where its surface is
export function sea(s: Kit, from: number, lasts: number, level: (share: number, seconds: number) => number, { low = s.height, colors = s.colors, layer = 'back', stays = true, alpha = 0.94 }: { low?: number; stays?: boolean; alpha?: number } & Shape = {}) {
  s.paint(from, lasts, (b, k, t) => {
    const top = level(k, t)
    if (top >= low) return
    const crest = (row: number, speed: number, high: number) => range(Math.ceil(s.width / 4) + 1).map((i) => ({ x: i * 4, y: top + row + Math.sin(i * 0.55 + t * speed) * high + Math.sin(i * 0.21 - t * speed * 0.6) * high }))
    const band = (row: number, speed: number, high: number, color: string, share: number) => b.poly([...crest(row, speed, high), { x: s.width + 4, y: low }, { x: 0, y: low }], color, alpha * share)
    band(0, 3, 1.6, colors[1], 1)
    band(2, 3, 1.6, colors[0], 1)
    band(9, -2.2, 2, colors[2], 0.55)
  }, layer, stays)
}

// Jumps to a new shape many times a second
export function lightning(s: Kit, from: number, lasts: number, a: Point, z: Point, { colors = [s.colors[0], '#ffffff', s.colors[2]], thick = 4, bend = 16, layer = 'front' }: { thick?: number; bend?: number } & Shape = {}) {
  s.paint(from, lasts, (b, k, t) => {
    const beat = Math.floor(t * 24)
    const joints = 7
    const [dx, dy] = [z.x - a.x, z.y - a.y]
    const long = Math.max(1, Math.hypot(dx, dy))
    const path = range(joints + 1).map((i) => {
      const off = i === 0 || i === joints ? 0 : (luck(beat * 13 + i) - 0.5) * 2 * bend
      return { x: a.x + (dx * i) / joints - (dy / long) * off, y: a.y + (dy * i) / joints + (dx / long) * off }
    })
    const alpha = 1 - span(k, 0.6, 1)
    b.stroke(path, colors[0], thick + 2, thick, alpha * 0.55)
    b.stroke(path, colors[1], Math.max(1, thick - 2), 1, alpha)
    const from = path[3]!
    b.stroke([from, { x: from.x + (luck(beat) - 0.5) * 50, y: from.y + 24 }], colors[0], 2, 1, alpha)
  }, layer)
}

// The ground opens in every direction and stays that way
export function cracks(s: Kit, from: number, at: Point & { feet: number }, { reach = 70, arms = 9, color = '#1b1230', glow, stays = true }: { reach?: number; arms?: number; color?: string; glow?: string; stays?: boolean } = {}) {
  s.paint(from, 0.22, (b, k) => range(arms).forEach((i) => {
    const angle = (i / arms) * TURN + luck(i) * 0.5
    const far = reach * (0.6 + luck(i + 3) * 0.5) * ease.out(k)
    const step = (share: number, turn: number) => ({ x: at.x + Math.cos(angle + turn) * far * share, y: at.feet + Math.sin(angle + turn) * far * share * 0.3 })
    const path = [step(0.08, 0), step(0.4, 0.22 * (i % 2 ? 1 : -1)), step(0.72, -0.12), step(1, 0.1)]
    if (glow) b.stroke(path, glow, 5, 2, 0.6)
    b.stroke(path, color, 3, 1)
  }), 'floor', stays)
}

// Rays that turn slowly around a light
export function shine(s: Kit, from: number, lasts: number, at: Point, { rays = 10, reach = 150, color = s.colors[1], alpha = 0.3, spin = 0.06, layer = 'back', stays = false }: { rays?: number; reach?: number; color?: string; alpha?: number; spin?: number; layer?: Layer; stays?: boolean } = {}) {
  s.paint(from, lasts, (b, k, t) => range(rays).forEach((i) => {
    const angle = (i / rays + t * spin) * TURN
    const far = reach * ease.out(span(k, 0, 0.5)) * (i % 2 ? 1 : 0.7)
    if (far > 2) b.ray(at, { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far }, 1, far * 0.13, color, alpha * (stays ? 1 : 1 - span(k, 0.6, 1)))
  }), layer, stays)
}

// One light from above
export function spotlight(s: Kit, from: number, lasts: number, at: Point & { feet: number }, { wide = 42, color = '#fff6cf', alpha = 0.26, stays = true }: { wide?: number; color?: string; alpha?: number; stays?: boolean } = {}) {
  s.paint(from, lasts, (b, k) => {
    const open = wide * ease.out(k)
    b.ray({ x: at.x - s.ahead * 40, y: -10 }, { x: at.x, y: at.feet }, 4, open, color, alpha)
    b.disc(at.x, at.feet, open, color, alpha * 1.6, 0.26)
  }, 'floor', stays)
}

// Streaks that race past, for anything fast
export function rush(s: Kit, from: number, lasts: number, { count = 26, color = '#ffffff', alpha = 0.7, down = false }: { count?: number; color?: string; alpha?: number; down?: boolean } = {}) {
  range(count).forEach((i) => s.paint(from + luck(i) * lasts * 0.7, 0.16, (b, k) => {
    const long = 26 + luck(i + 7) * 50
    if (down) b.rect(luck(i + 2) * s.width, k * (s.height + long) - long, 1 + (i % 2), long, color, alpha * (1 - k * 0.5))
    else b.rect((s.ahead > 0 ? k : 1 - k) * (s.width + long) - long, luck(i + 2) * s.height, long, 1 + (i % 2), color, alpha * (1 - k * 0.5))
  }))
}

// Puffs that grow, rise and dwindle
export function smoke(s: Kit, from: number, at: Point, { count = 9, reach = 34, size = 13, colors = ['#cfd3e4', '#9aa0bd', '#6a6f92'], lasts = 0.7, rise = 26, layer = 'front' }: { count?: number; reach?: number; size?: number; lasts?: number; rise?: number } & Shape = {}) {
  range(count).forEach((i) => s.paint(from + luck(i) * 0.12, lasts, (b, k) => {
    const angle = (i / count) * TURN
    const [x, y] = [at.x + Math.cos(angle) * reach * ease.out(k), at.y + Math.sin(angle) * reach * 0.5 * ease.out(k) - rise * k]
    const big = size * (0.6 + 0.6 * ease.out(k)) * (0.7 + luck(i + 4) * 0.6) * (1 - ease.in(span(k, 0.35, 1)))
    if (big < 1) return
    b.disc(x, y, big, colors[2])
    b.disc(x - 1, y - 2, big * 0.78, i % 2 ? colors[1] : colors[0])
  }, layer))
}

// Something long and alive that reaches from one spot to another: arm, root, thread
export function reachOut(s: Kit, from: number, lasts: number, a: Point, z: Point, { thick = 7, colors = s.colors, sway = 14, layer = 'front', stays = false, seed = 0, suckers = false }: { thick?: number; sway?: number; stays?: boolean; seed?: number; suckers?: boolean } & Shape = {}) {
  s.paint(from, lasts, (b, k, t) => {
    // Out quickly, back slowly
    const out = stays ? ease.out(span(k, 0, 0.6)) : ease.out(span(k, 0, 0.45)) * (1 - ease.in(span(k, 0.6, 1)))
    if (out < 0.04) return
    const path = range(13).map((i) => {
      const share = (i / 12) * out
      const spot = between(a, z, share, 20)
      return { x: spot.x + Math.sin(share * 5 + t * 6 + seed) * sway * share, y: spot.y + Math.cos(share * 4 + seed) * sway * 0.4 * share }
    })
    b.stroke(path, colors[2], thick + 2, 3)
    b.stroke(path, colors[0], thick, 1)
    if (suckers) path.forEach(({ x, y }, i) => i % 2 && b.disc(x, y + 1, Math.max(1, (thick / 3) * (1 - i / 14)), colors[1]))
  }, layer, stays)
}

// The colour of the sky behind everybody
export function sky(s: Kit, from: number, lasts: number, color: string, alpha = 0.7) {
  s.paint(from, lasts, (b, k) => b.wash(color, alpha * k), 'floor', true)
}

export function starfield(s: Kit, from: number, { count = 40, color = '#ffffff' }: { count?: number; color?: string } = {}) {
  s.paint(from, 0.4, (b, k, t) => range(count).forEach((i) => {
    const bright = 0.5 + 0.5 * Math.sin(t * 5 + i * 2)
    b.rect(luck(i) * s.width, luck(i + 60) * s.height * 0.6, 1 + Number(i % 7 === 0), 1 + Number(i % 7 === 0), color, k * (0.3 + bright * 0.7))
  }), 'floor', true)
}

// Falls from the sky and lands, squashed for a moment
export const dropTo = (k: number, height: number, ground: number) => mix(-height, ground, ease.in(Math.min(1, k)))
