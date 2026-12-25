import type { Mark } from '../crew/habits'
import type { Ctx } from './canvas'
import { css, type Light } from './light'
import type { Random } from '../../../life/random'

const GLYPHS = {
  heart: ['.x.x.', 'xoxxx', 'xxxxx', '.xxx.', '..x..'],
  note: ['..xx.', '..x.x', '..x..', 'xxx..', 'xxx..'],
  spark: ['..x..', '..o..', 'xoooX', '..o..', '..x..'],
  gleam: ['..x..', '..x..', 'xxoxx', '..x..', '..x..'],
  leaf: ['..xx', '.xox', 'xox.', 'xx..'],
  snow: ['x.x.x', '.xxx.', 'xxoxx', '.xxx.', 'x.x.x'],
  drop: ['.x.', 'xox', 'xxx', '.x.'],
  sleep: ['xxxx', '..x.', '.x..', 'xxxx'],
} as const
const INKS: Record<string, readonly [string, string]> = {
  heart: ['#e8576a', '#ffc2c0'], note: ['#fff1c9', '#fff1c9'], spark: ['#ff9d3c', '#fff0a8'], gleam: ['#ffe07a', '#ffffff'],
  leaf: ['#4f9a5a', '#a9dc7c'], snow: ['#cdeefa', '#ffffff'], drop: ['#5fb7d8', '#dff6ff'], sleep: ['#e6ecff', '#e6ecff'], puff: ['#e9d8ee', '#ffffff'],
}
const OUTLINE = '#2a2148'

interface Bit { kind: Mark | 'smoke' | 'ember' | 'chip'; x: number; y: number; vx: number; vy: number; pull: number; age: number; life: number; size: number; beat: number }

const LIMIT = 160

export class Particles {
  private bits: Bit[] = []
  private smoke: string[] = ['#fff', '#ddd', '#ccc']

  constructor(private readonly random: Random) {}

  relight(light: Light) {
    this.smoke = light.ink.smoke.map((color) => css(color))
  }

  private add(bit: Omit<Bit, 'age' | 'beat'>) {
    if (this.bits.length < LIMIT) this.bits.push({ ...bit, age: 0, beat: this.random() * 6.3 })
  }

  puffOf(x: number, y: number, size = 2) {
    this.add({ kind: 'smoke', x, y, vx: 2 + this.random() * 2, vy: -6 - this.random() * 3, pull: 0.8, life: 4 + this.random() * 2, size })
  }

  ember(x: number, y: number) {
    this.add({ kind: 'ember', x, y, vx: (this.random() - 0.4) * 12, vy: -20 - this.random() * 16, pull: 4, life: 1 + this.random() * 1.2, size: 1 })
  }

  splash(x: number, y: number, count = 5) {
    for (let i = 0; i < count; i++) this.add({ kind: 'chip', x, y, vx: (this.random() - 0.5) * 44, vy: -26 - this.random() * 24, pull: 110, life: 0.55, size: 1 })
  }

  mark(kind: Mark, x: number, y: number) {
    if (kind === 'steam') return this.puffOf(x, y, 2)
    const calm = kind === 'sleep' || kind === 'note'
    this.add({ kind, x: x + (this.random() - 0.5) * 12, y, vx: calm ? 4 : (this.random() - 0.5) * 6, vy: calm ? -8 : -13, pull: calm ? 0 : 3, life: calm ? 2.6 : 1.9, size: 1 })
  }

  step(dt: number) {
    for (const bit of this.bits) {
      bit.age += dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bit.vy += bit.pull * dt
    }
    this.bits = this.bits.filter(({ age, life }) => age < life)
  }

  clear() {
    this.bits = []
  }

  // Smoke hangs behind the crew, marks float in front
  draw(ctx: Ctx, left: number, top: number, front: boolean) {
    for (const bit of this.bits) {
      const small = bit.kind === 'smoke'
      if (small === front) continue
      const share = bit.age / bit.life
      const x = Math.round(bit.x - left + (bit.kind === 'smoke' || bit.kind === 'sleep' || bit.kind === 'note' ? Math.sin(bit.beat + bit.age * 2) * 2 : 0))
      const y = Math.round(bit.y - top)
      if (bit.kind === 'smoke') this.cloudlet(ctx, x, y, Math.round(bit.size + share * 3), share)
      else if (bit.kind === 'ember') dot(ctx, x, y, share < 0.5 ? '#ffd76a' : '#ff7a35')
      else if (bit.kind === 'chip') dot(ctx, x, y, '#dff6ff')
      else if (bit.kind === 'puff') this.cloudlet(ctx, x, y, 2 + Math.round(share * 2), share)
      else if (share < 0.8 || Math.floor(bit.age * 12) % 2) glyph(ctx, bit.kind as keyof typeof GLYPHS, x, y)
    }
    ctx.globalAlpha = 1
  }

  private cloudlet(ctx: Ctx, x: number, y: number, radius: number, share: number) {
    ctx.globalAlpha = share < 0.4 ? 0.62 : share < 0.7 ? 0.38 : 0.18
    ctx.fillStyle = this.smoke[share < 0.5 ? 1 : 0]!
    ctx.fillRect(x - radius, y - radius + 1, radius * 2, radius * 2 - 2)
    ctx.fillRect(x - radius + 1, y - radius, radius * 2 - 2, radius * 2)
    ctx.globalAlpha = 1
  }
}

function dot(ctx: Ctx, x: number, y: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, 1, 1)
}

function glyph(ctx: Ctx, kind: keyof typeof GLYPHS, x: number, y: number) {
  const rows = GLYPHS[kind]
  const [ink, bright] = INKS[kind]!
  const paint = (color: string | null, dx: number, dy: number) => rows.forEach((row, r) => [...row].forEach((letter, c) => {
    if (letter === '.') return
    ctx.fillStyle = color ?? (letter === 'o' ? bright : ink)
    ctx.fillRect(x + c + dx, y + r + dy, 1, 1)
  }))
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) paint(OUTLINE, dx, dy)
  paint(null, 0, 0)
}
