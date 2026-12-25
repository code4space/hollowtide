import type { RingView, Touch } from '@hollowtide/contracts'
import { chance, clamp, during, glide, makeSheet, pack, paintPixels, bayer, type Ctx, type RGB, type Sheet, type Spot } from '../../../stage/canvas'
import { bar, dot } from '../../../stage/strokes'
import { radiusAt, type Reach } from './closing'
import type { Step } from './Round'

const INK = '#120d26'
const GOLD: RGB = [240, 174, 60]
const PALE = '#cfe8e2'
const NEAR = '#ffd98a'
const NOW = '#ffffff'
const THORN = '#a9689c'
const THORN_NEAR = '#e07a9c'
const DUST = '#7f7896'
const TURN = Math.PI * 2
// The soft band never swallows the guest
const INNERMOST = 0.62
const PIECES = 14
const THORNS = 11
// Seconds that the end of a ring can be seen
const FADES: Record<Touch, number> = { perfect: 0.62, good: 0.5, missed: 0.7, startled: 0.6, ignored: 0.4 }

interface Ending extends Step { at: number; radius: number }

// A round line of whole pixels, thick as wished
export function band(ctx: Ctx, x: number, y: number, inner: number, outer: number, ink: string, alpha = 1) {
  if (alpha <= 0.02 || outer < 1) return
  ctx.fillStyle = ink
  ctx.globalAlpha = Math.min(1, alpha)
  const [cx, cy] = [Math.round(x), Math.round(y)]
  const high = Math.floor(outer)
  for (let row = -high; row <= high; row++) {
    const wide = Math.round(Math.sqrt(outer * outer - row * row))
    const hole = Math.abs(row) < inner ? Math.round(Math.sqrt(inner * inner - row * row)) : 0
    if (!hole) ctx.fillRect(cx - wide, cy + row, wide * 2, 1)
    else if (wide > hole) {
      ctx.fillRect(cx - wide, cy + row, wide - hole, 1)
      ctx.fillRect(cx + hole, cy + row, wide - hole, 1)
    }
  }
  ctx.globalAlpha = 1
}

// Points outwards where a real ring is smooth
function thorns(ctx: Ctx, x: number, y: number, radius: number, ink: string, turn: number, alpha: number) {
  ctx.globalAlpha = alpha
  for (let i = 0; i < THORNS; i++) {
    const at = (reach: number, angle: number): Spot => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
    const from = turn + (i / THORNS) * TURN
    const wide = TURN / THORNS
    const tip = at(radius + 8, from + wide * 0.5)
    for (const [ends, size] of [[INK, 4], [ink, 2]] as const) {
      bar(ctx, at(radius - 2, from + wide * 0.08), tip, ends, size)
      bar(ctx, tip, at(radius - 2, from + wide * 0.62), ends, size)
    }
  }
  ctx.globalAlpha = 1
}

function haloOf(inner: number, core: readonly [number, number], outer: number): Sheet {
  const half = Math.ceil(outer) + 1
  const sheet = makeSheet(half * 2 + 1, half * 2 + 1)
  const [low, high] = core
  paintPixels(sheet, (px, py) => {
    const reach = Math.hypot(px - half, py - half)
    if (reach < inner || reach > outer) return 0
    if (reach >= low && reach <= high) return pack([255, 226, 150], 150)
    const share = reach < low ? (reach - inner) / Math.max(1, low - inner) : (outer - reach) / Math.max(1, outer - high)
    return share * 0.85 > bayer(px, py) ? pack(GOLD, 96) : 0
  })
  return sheet
}

// Light that also works on glass, where nothing lies below
function flashOf(radius: number): Sheet {
  const sheet = makeSheet(radius * 2 + 1, radius * 2 + 1)
  paintPixels(sheet, (px, py) => {
    const share = 1 - Math.hypot(px - radius, py - radius) / radius
    return share * 0.8 > bayer(px, py) ? pack([255, 236, 170], 170) : 0
  })
  return sheet
}

interface Look { x: number; y: number; reach: Reach; calm: boolean }

// Paints the glow, the rings and what becomes of them
export class RingBoard {
  private endings: Ending[] = []
  private halo: Sheet | null = null
  private haloKey = ''
  private light: Sheet | null = null
  private flash = 0
  private readonly lead: RingView | undefined

  constructor(private readonly rings: readonly RingView[]) {
    this.lead = rings.find(({ decoy }) => !decoy)
  }

  clear() {
    this.endings = []
    this.flash = 0
  }

  end(step: Step, t: number, reach: Reach) {
    this.endings = [...this.endings.filter(({ at }) => t - at < 1000), { ...step, at: t, radius: radiusAt(this.rings[step.ring]!, t, reach) }]
    if (step.verdict === 'perfect') this.flash = 1
  }

  step(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 2.6)
  }

  // As wide as the time in which a touch counts
  private glowFor(reach: Reach): Sheet | null {
    const { lead } = this
    if (!lead) return null
    const key = `${reach.glow} ${reach.far}`
    if (this.halo && key === this.haloKey) return this.halo
    const at = (off: number) => radiusAt(lead, lead.meets + off, reach)
    const core = [Math.min(reach.glow - 2, at(lead.perfect)), Math.max(reach.glow + 2, at(-lead.perfect))] as const
    this.haloKey = key
    this.halo = haloOf(Math.max(reach.glow * INNERMOST, at(lead.good)), core, at(-lead.good))
    return this.halo
  }

  private drawGlow(ctx: Ctx, t: number, { x, y, reach, calm }: Look) {
    const halo = this.glowFor(reach)
    if (!halo) return
    const pulse = calm ? 0.9 : 0.78 + Math.sin(t / 260) * 0.12
    ctx.globalAlpha = Math.min(1, pulse + this.flash * 0.3)
    ctx.drawImage(halo.canvas, Math.round(x) - (halo.canvas.width >> 1), Math.round(y) - (halo.canvas.height >> 1))
    ctx.globalAlpha = 1
    band(ctx, x, y, reach.glow - 1, reach.glow + 1, this.flash > 0.4 ? NOW : '#fff3b0', 0.9)
    if (this.flash <= 0.3 || calm) return
    this.light ??= flashOf(Math.round(reach.glow * 1.5))
    ctx.globalAlpha = (this.flash - 0.3) * 0.8
    ctx.drawImage(this.light.canvas, Math.round(x) - (this.light.canvas.width >> 1), Math.round(y) - (this.light.canvas.height >> 1))
    ctx.globalAlpha = 1
  }

  private drawRing(ctx: Ctx, ring: RingView, t: number, order: number, { x, y, reach, calm }: Look) {
    const radius = radiusAt(ring, t, reach)
    const off = Math.abs(t - ring.meets)
    const shown = during(t, ring.opens, ring.opens + 160) * (order ? 0.6 : 1)
    const [near, now] = [off <= ring.good, off <= ring.perfect]
    if (ring.decoy) return thorns(ctx, x, y, radius, near ? THORN_NEAR : THORN, calm ? 0 : t / 900, shown)
    const half = now ? 2 : near ? 1.5 : 1
    band(ctx, x, y, radius - half - 1, radius + half + 1, INK, shown * 0.75)
    band(ctx, x, y, radius - half, radius + half, now ? NOW : near ? NEAR : PALE, shown)
  }

  draw(ctx: Ctx, t: number, next: number, look: Look) {
    this.drawGlow(ctx, t, look)
    // The one to touch lies on top
    for (let i = this.rings.length - 1; i >= next; i--) {
      const ring = this.rings[i]!
      if (t >= ring.opens) this.drawRing(ctx, ring, t, i - next, look)
    }
    for (const ending of this.endings) this.drawEnding(ctx, ending, t, look)
  }

  private drawEnding(ctx: Ctx, ending: Ending, t: number, { x, y, reach, calm }: Look) {
    const { verdict, at, radius, ring } = ending
    const age = (t - at) / 1000 / FADES[verdict]
    if (age < 0 || age >= 1) return
    const rest = 1 - age
    if (verdict === 'perfect') {
      band(ctx, x, y, reach.glow - 2 - rest * 2, reach.glow + 2 + rest * 3, NOW, rest)
      if (!calm) this.drawRays(ctx, x, y, reach.glow, age)
      return
    }
    if (verdict === 'good') return band(ctx, x, y, reach.glow + age * 9 - 1, reach.glow + age * 9 + 1, NEAR, rest)
    if (verdict === 'ignored') return thorns(ctx, x, y, Math.max(6, radius * (1 - age * 0.3)), DUST, 0, rest * 0.6)
    if (verdict === 'startled') return thorns(ctx, x, y, radius + (calm ? 0 : glide(age) * 34), THORN_NEAR, ring, rest)
    if (calm) return band(ctx, x, y, radius - 1, radius + 1, DUST, rest * 0.7)
    this.drawPieces(ctx, x, y, radius, age, ring)
  }

  private drawRays(ctx: Ctx, x: number, y: number, glow: number, age: number) {
    const [from, to] = [glow + 6 + glide(age) * 16, glow + 10 + glide(clamp(age * 1.6)) * 24]
    ctx.globalAlpha = 1 - age
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TURN
      const long = i % 3 ? 0.6 : 1
      bar(ctx, [x + Math.cos(angle) * from, y + Math.sin(angle) * from], [x + Math.cos(angle) * (from + (to - from) * long), y + Math.sin(angle) * (from + (to - from) * long)], i % 3 ? '#ffe9a0' : NOW, i % 3 ? 1 : 2)
    }
    ctx.globalAlpha = 1
  }

  // It falls apart and drops
  private drawPieces(ctx: Ctx, x: number, y: number, radius: number, age: number, salt: number) {
    ctx.globalAlpha = 1 - age
    for (let i = 0; i < PIECES; i++) {
      const start = (i / PIECES) * TURN
      const fall = age * age * (26 + chance(i, salt) * 34)
      for (let part = 0; part < 7; part++) {
        const angle = start + part * 0.034
        dot(ctx, x + Math.cos(angle) * (radius + age * 4), y + Math.sin(angle) * (radius + age * 4) + fall, 2, DUST)
      }
    }
    ctx.globalAlpha = 1
  }
}
