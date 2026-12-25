import type { Mark } from '../features/hub/crew/habits'

// Small drawn signs above a creature
export type Sign = Mark | 'huh' | 'oh' | 'dots' | 'gloom'

const GLYPHS: Record<Exclude<Sign, 'puff' | 'steam'>, readonly string[]> = {
  heart: ['.x.x.', 'xoxxx', 'xxxxx', '.xxx.', '..x..'],
  note: ['..xx.', '..x.x', '..x..', 'xxx..', 'xxx..'],
  spark: ['..x..', '..o..', 'xooox', '..o..', '..x..'],
  gleam: ['..x..', '..x..', 'xxoxx', '..x..', '..x..'],
  leaf: ['..xx', '.xox', 'xox.', 'xx..'],
  snow: ['x.x.x', '.xxx.', 'xxoxx', '.xxx.', 'x.x.x'],
  drop: ['.x.', 'xox', 'xxx', '.x.'],
  sleep: ['xxxx', '..x.', '.x..', 'xxxx'],
  huh: ['.xx.', 'x..x', '..x.', '....', '..x.'],
  oh: ['xx', 'xx', 'xx', '..', 'xx'],
  dots: ['x.x.x'],
  gloom: ['.xxx.', 'xxxxx', 'xxxxx', '.x.x.', 'x.x..'],
}
const INKS: Record<Exclude<Sign, 'steam'>, readonly [ink: string, bright: string]> = {
  heart: ['#e8576a', '#ffc2c0'], note: ['#fff1c9', '#fff1c9'], spark: ['#ff9d3c', '#fff0a8'], gleam: ['#ffe07a', '#ffffff'],
  leaf: ['#4f9a5a', '#a9dc7c'], snow: ['#cdeefa', '#ffffff'], drop: ['#5fb7d8', '#dff6ff'], sleep: ['#e6ecff', '#e6ecff'], puff: ['#e9d8ee', '#ffffff'],
  huh: ['#fff1c9', '#fff1c9'], oh: ['#ffcf4a', '#ffcf4a'], dots: ['#e6ecff', '#e6ecff'], gloom: ['#6f6a94', '#6f6a94'],
}
const OUTLINE = '#2a2148'

type Ctx = CanvasRenderingContext2D

export function drawSign(ctx: Ctx, sign: Exclude<Sign, 'puff' | 'steam'>, x: number, y: number) {
  const rows = GLYPHS[sign]
  const [ink, bright] = INKS[sign]
  const paint = (color: string | null, dx: number, dy: number) => rows.forEach((row, r) => [...row].forEach((letter, c) => {
    if (letter === '.') return
    ctx.fillStyle = color ?? (letter === 'o' ? bright : ink)
    ctx.fillRect(x + c + dx, y + r + dy, 1, 1)
  }))
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) paint(OUTLINE, dx, dy)
  paint(null, 0, 0)
}

interface Floating { sign: Sign; x: number; y: number; drift: number; age: number }
const LIVES = 1.5
const MOST = 8

// Signs on their way up, for a canvas without particles of its own
export class Signs {
  private floating: Floating[] = []

  add(sign: Sign, x: number, y: number, drift = 0) {
    if (this.floating.length < MOST) this.floating.push({ sign, x, y, drift, age: 0 })
  }

  get any() {
    return this.floating.length > 0
  }

  clear() {
    this.floating = []
  }

  step(dt: number) {
    if (!this.floating.length) return
    for (const one of this.floating) one.age += dt
    this.floating = this.floating.filter(({ age }) => age < LIVES)
  }

  draw(ctx: Ctx) {
    for (const { sign, x, y, drift, age } of this.floating) {
      const share = age / LIVES
      const [left, top] = [Math.round(x + drift * age + Math.sin(age * 5 + x) * 1.5), Math.round(y - 13 * age)]
      if (share > 0.8 && Math.floor(age * 12) % 2) continue
      if (sign !== 'puff' && sign !== 'steam') { drawSign(ctx, sign, left - 2, top); continue }
      const radius = 2 + Math.round(share * 2)
      ctx.globalAlpha = share < 0.4 ? 0.75 : 0.4
      ctx.fillStyle = INKS.puff[sign === 'steam' ? 1 : 0]
      ctx.fillRect(left - radius, top - radius + 1, radius * 2, radius * 2 - 2)
      ctx.fillRect(left - radius + 1, top - radius, radius * 2 - 2, radius * 2)
      ctx.globalAlpha = 1
    }
  }
}
