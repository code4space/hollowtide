import type { Element, RingView, Touch } from '@hollowtide/contracts'
import { bayer, chance, clamp, during, glide, rgbOf, makeSheet, pack, paintPixels, seeded, type Ctx, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { Motes } from '../../../stage/motes'
import { bar, dot, stamp, TURN } from '../../../stage/strokes'
import { radiusAt, type Reach } from './closing'
import { endOf } from './judge'
import { materialOf, type Adorn, type Material } from './materials'
import type { Held, Step } from './Round'
import { ZONE_INKS, zoneAt, type ZoneAt } from './zones'

const INK = '#120d26'
const NOW = '#ffffff'
const CORE = '#fff3b0'
const LEAF = '#b6f7a8'
const THORN = '#a873ee'
const THORN_NEAR = '#cfa2ff'
const DUST = '#7f7896'
// The soft band never swallows the guest
const INNERMOST = 0.7
// Outside of this the purple would only be noise
const FARTHEST = 2
const LATE = 5
const PIECES = 14
const THORNS = 11
// Seconds that the end of a ring can be seen
const FADES: Record<Touch, number> = { perfect: 0.62, good: 0.5, missed: 0.8, startled: 0.7, ignored: 0.4 }
const BETWEEN = 0.1
// Of the way inwards that a burst lets its light go
const HOMING = 0.62

interface Ending extends Step { at: number; radius: number }
interface Homing { angle: number; reach: number; age: number; wait: number; ink: string }

// A round line of whole pixels, thick as wished
function band(ctx: Ctx, x: number, y: number, inner: number, outer: number, ink: string | CanvasPattern, alpha = 1) {
  if (alpha <= 0.02 || outer < 1 || outer <= inner) return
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
function arc(ctx: Ctx, x: number, y: number, radius: number, [from, to]: Spot, ink: string, size: number, gaps = 0) {
  const steps = Math.ceil(radius * (to - from) * 1.2)
  for (let i = 0; i <= steps; i++) {
    if (gaps && i % gaps < gaps / 2) continue
    const angle = from + ((to - from) * i) / steps
    dot(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, size, ink)
  }
}

// Points outwards where a real ring is smooth
function thorns(ctx: Ctx, x: number, y: number, radius: number, ink: string, turn: number, alpha: number) {
  ctx.globalAlpha = alpha
  for (let i = 0; i < THORNS; i++) {
    const at = (reach: number, angle: number): Spot => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
    const from = turn + (i / THORNS) * TURN
    const wide = TURN / THORNS
    const tip = at(radius + 9, from + wide * 0.5)
    for (const [ends, size] of [[INK, 4], [ink, 2]] as const) {
      bar(ctx, at(radius - 2, from + wide * 0.08), tip, ends, size)
      bar(ctx, tip, at(radius - 2, from + wide * 0.62), ends, size)
    }
  }
  ctx.globalAlpha = 1
}

const [GOLD, GREEN, PURPLE] = [rgbOf(ZONE_INKS.perfect), rgbOf(ZONE_INKS.good), rgbOf(ZONE_INKS.wait)]
// Dots along the green, as on the dial of a clock
const TEETH = 4
interface Edges { least: number; inner: number; low: number; high: number; outer: number; far: number }
// Gold is whole, green has teeth, purple is only hatched: three shapes for eyes that mix up colours
function zonesOf({ least, inner, low, high, outer, far }: Edges): Sheet {
  const half = Math.ceil(far) + 1
  const sheet = makeSheet(half * 2 + 1, half * 2 + 1)
  paintPixels(sheet, (px, py) => {
    const [dx, dy] = [px - half, py - half]
    const reach = Math.hypot(dx, dy)
    if (reach < least || reach > far) return 0
    if (reach >= low && reach <= high) return pack(GOLD, 225)
    if (reach >= inner && reach <= outer) {
      const tooth = Math.floor((Math.atan2(dy, dx) * outer) / TEETH) & 1
      return pack(GREEN, reach > outer - 1.2 ? 235 : tooth ? 190 : 100)
    }
    const away = reach > outer ? (reach - outer) / Math.max(1, far - outer) : 0
    return ((px + py) & 3) < 2 && 1 - away * 0.85 > bayer(px, py) ? pack(PURPLE, 210) : 0
  })
  return sheet
}

// Every second dot, so whatever lies below can be seen
const veils = new Map<string, CanvasPattern | null>()
function veilOf(ctx: Ctx, ink: string) {
  if (!veils.has(ink)) {
    const { canvas, ctx: pen } = makeSheet(2, 2)
    pen.fillStyle = ink
    pen.fillRect(0, 0, 1, 1)
    pen.fillRect(1, 1, 1, 1)
    veils.set(ink, ctx.createPattern(canvas, 'repeat'))
  }
  return veils.get(ink) ?? ink
}

// Each verdict has a shape of its own
const STAR = ['...a...', '...a...', '..aba..', 'aabbbaa', '..aba..', '...a...', '...a...']
const CHECK = ['.......', '......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....']
const CROSS = ['c...c', '.c.c.', '..c..', '.c.c.', 'c...c']
const PRICK = ['..d..', '..d..', 'ddedd', '..d..', '..d..']
const GEM_INKS = { a: ZONE_INKS.perfect, b: NOW, c: THORN, d: THORN_NEAR, e: NOW, g: LEAF }
const GEMS: Partial<Record<Touch, readonly string[]>> = { perfect: STAR, good: CHECK, missed: CROSS, startled: PRICK }
// The ring itself says as well where it is
const LINES: Record<ZoneAt, readonly [ink: string, half: number]> = { far: [NOW, 1.2], early: [NOW, 1.2], good: [LEAF, 1.6], perfect: [NOW, 2.2], late: [THORN, 1.2] }

export interface Look {
  x: number
  y: number
  reach: Reach
  calm: boolean
  // Seconds, for everything that only moves for beauty
  time: number
}

// Paints the light around the guest, the rings, and what becomes of them
export class RingBoard {
  // Takes the place of what the element would do
  finish: Adorn | null = null
  private endings: Ending[] = []
  private readonly halos = new Map<string, Sheet>()
  private readonly motes = new Motes(seeded(5))
  private homing: Homing[] = []
  private flash = 0
  private readonly lead: RingView | undefined
  private readonly honest: number[]

  // The second verse is made of the second element
  constructor(private readonly rings: readonly RingView[], private readonly elements: readonly Element[], private readonly second = Infinity) {
    this.lead = rings.find(({ decoy }) => !decoy) ?? rings[0]
    this.honest = rings.flatMap(({ decoy }, i) => (decoy ? [] : [i]))
  }

  clear() {
    this.endings = []
    this.homing = []
    this.motes.clear()
    this.flash = 0
  }

  private materialAt(t: number): Material {
    return materialOf((t >= this.second ? this.elements[1] : undefined) ?? this.elements[0]!)
  }

  end(step: Step, t: number, { x, y, reach, calm }: Look) {
    const ring = this.rings[step.ring]!
    this.endings = [...this.endings.filter(({ at }) => t - at < 1000), { ...step, at: t, radius: radiusAt(ring, t, reach) }]
    if (calm) return
    const { inks } = this.materialAt(ring.opens)
    if (step.verdict === 'perfect') {
      this.flash = 1
      this.throwOut(x, y, reach.glow, 34, inks, 70)
      this.callHome(reach.glow, 16, inks)
    }
    if (step.verdict === 'good') {
      this.throwOut(x, y, reach.glow, 10, inks, 34)
      this.callHome(reach.glow, 6, inks)
    }
    if (step.verdict === 'startled') this.throwOut(x, y, reach.glow, 22, [THORN, THORN_NEAR, NOW], 90)
  }
  private throwOut(x: number, y: number, reach: number, count: number, inks: readonly string[], force: number) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TURN + chance(i, count) * 0.2
      const speed = force * (0.4 + chance(i, 3) * 0.8)
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
      this.motes.add({ x: x + dx * reach, y: y + dy * reach, vx: dx * speed, vy: dy * speed - 14, life: 0.45 + chance(i, 9) * 0.45, size: i % 3 ? 2 : 3, color: inks[i % inks.length]!, pull: 70 })
    }
  }
  // Light that goes to the guest and stays with it
  private callHome(reach: number, count: number, inks: readonly string[]) {
    for (let i = 0; i < count; i++) this.homing.push({ angle: (i / count) * TURN, reach, age: 0, wait: 0.12 + chance(i, 21) * 0.2, ink: inks[i % 2]! })
  }

  step(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 2.6)
    this.motes.step(dt)
    for (const light of this.homing) light.age += dt
    this.homing = this.homing.filter(({ age, wait }) => age < wait + 0.5)
  }

  // As wide as the time in which a touch counts
  private haloFor(reach: Reach): Sheet | null {
    const { lead } = this
    if (!lead) return null
    const key = `${reach.glow} ${reach.far}`
    const known = this.halos.get(key)
    if (known) return known
    const at = (off: number) => radiusAt(lead, lead.meets + off, reach)
    const outer = at(-lead.good)
    const inner = Math.max(reach.glow * INNERMOST, at(lead.good))
    const sheet = zonesOf({
      least: inner - LATE, inner, low: Math.min(reach.glow - 2, at(lead.perfect)), high: Math.max(reach.glow + 2, at(-lead.perfect)),
      outer, far: Math.min(reach.far, Math.max(outer + LATE, at(-lead.good * FARTHEST))),
    })
    this.halos.set(key, sheet)
    return sheet
  }

  // The light the rings are waited for in, and what every ring has left on it
  under(ctx: Ctx, t: number, told: readonly Step[], { mended, fades, ...look }: Look & { mended: number | null; fades: number }) {
    const { x, y, reach, calm, time } = look
    const { inks, light, adorn } = this.materialAt(t)
    const halo = this.haloFor(reach)
    if (!halo || fades <= 0) return
    const pulse = calm ? 0.95 : 0.9 + Math.sin(time * 4) * 0.06
    if (this.flash > 0.2) drawGlow(ctx, x, y, Math.round(reach.glow * 1.7), light, this.flash)
    ctx.globalAlpha = Math.min(1, pulse + this.flash * 0.3) * fades
    ctx.drawImage(halo.canvas, Math.round(x) - (halo.canvas.width >> 1), Math.round(y) - (halo.canvas.height >> 1))
    ctx.globalAlpha = 0.4 * fades
    // Around the zones, so their colours stay their own
    if (!calm) (this.finish ?? adorn)(ctx, { x, y, r: halo.canvas.width / 2, t: time, inks })
    ctx.globalAlpha = fades
    this.drawTrust(ctx, told, mended, look)
    ctx.globalAlpha = 1
  }

  private drawTrust(ctx: Ctx, told: readonly Step[], mended: number | null, { x, y, reach: { glow } }: Look) {
    const { honest } = this
    const wide = TURN / honest.length
    honest.forEach((ring, i) => {
      const verdict = told[ring]?.verdict
      const from = -Math.PI / 2 + i * wide + (honest.length > 1 ? BETWEEN / 2 : 0)
      const span: Spot = [from, from + wide - (honest.length > 1 ? BETWEEN : 0)]
      const lit = this.flash > 0.4 || verdict === 'perfect'
      if (verdict === 'missed' && ring !== mended) arc(ctx, x, y, glow, span, DUST, 1, 8)
      else arc(ctx, x, y, glow, span, lit ? NOW : verdict ? LEAF : CORE, lit ? 3 : 2)
    })
    // On top of the lines, where one ring ends and the next begins
    told.forEach(({ ring, verdict }) => {
      const gem = GEMS[ring === mended ? 'good' : verdict]
      const place = honest.filter((each) => each < ring).length
      const angle = -Math.PI / 2 + (place + (this.rings[ring]!.decoy ? 0 : 0.5)) * wide
      const [gx, gy] = [x + Math.cos(angle) * glow, y + Math.sin(angle) * glow]
      if (!gem) return
      dot(ctx, gx, gy, gem.length + 2, INK)
      stamp(ctx, gem, GEM_INKS, gx, gy)
    })
  }

  private drawRing(ctx: Ctx, ring: RingView, t: number, order: number, look: Look) {
    const { x, y, reach, calm, time } = look
    const radius = radiusAt(ring, t, reach)
    const zone = zoneAt(ring, t)
    const shown = during(t, ring.opens, ring.opens + 160) * (order ? 0.55 : 1)
    if (ring.decoy) return thorns(ctx, x, y, radius, zone === 'good' || zone === 'perfect' ? THORN_NEAR : THORN, calm ? 0 : t / 900, shown)
    const { inks, adorn } = this.materialAt(ring.opens)
    if (!calm) {
      ctx.globalAlpha = shown * 0.9
      ;(this.finish ?? adorn)(ctx, { x, y, r: radius, t: time, inks })
      ctx.globalAlpha = 1
    }
    if (ring.hold !== null) this.drawBody(ctx, ring, t, radius, shown, look)
    this.drawLine(ctx, x, y, radius, ...LINES[zone], shown)
  }
  private drawLine(ctx: Ctx, x: number, y: number, radius: number, ink: string, half: number, alpha: number) {
    band(ctx, x, y, radius - half - 1, radius + half + 1, INK, alpha * 0.75)
    band(ctx, x, y, radius - half, radius + half, ink, alpha)
  }

  // A long ring is as thick as it lasts. Its outer edge says when to let go
  private drawBody(ctx: Ctx, ring: RingView, t: number, inner: number, alpha: number, { x, y, reach }: Look) {
    const outer = this.outerAt(ring, t, reach)
    band(ctx, x, y, inner, outer, INK, alpha * 0.3)
    band(ctx, x, y, inner, outer, veilOf(ctx, CORE), alpha * 0.6)
    this.drawLine(ctx, x, y, outer, CORE, 1.2, alpha)
  }
  private outerAt(ring: RingView, t: number, reach: Reach) {
    const hold = ring.hold ?? 0
    return radiusAt({ ...ring, opens: ring.opens + hold, meets: endOf(ring) }, t, reach)
  }

  // Everything of it that has not gone into the light yet
  private drawHeld(ctx: Ctx, { ring: index, began, beginning }: Held, t: number, look: Look) {
    const { x, y, reach, calm, time } = look
    const ring = this.rings[index]!
    const { inks, adorn, light } = this.materialAt(ring.opens)
    const outer = Math.max(reach.glow, this.outerAt(ring, t, reach))
    const left = endOf(ring) - t
    const done = clamp((t - began) / Math.max(1, endOf(ring) - began))
    drawGlow(ctx, x, y, Math.round(reach.glow * 1.5), light, 0.3 + done * 0.5)
    band(ctx, x, y, reach.glow, outer, INK, 0.3)
    band(ctx, x, y, reach.glow, outer, veilOf(ctx, beginning === 'perfect' ? ZONE_INKS.perfect : LEAF), 0.85)
    if (!calm) (this.finish ?? adorn)(ctx, { x, y, r: outer, t: time * 1.6, inks })
    this.drawLine(ctx, x, y, outer, Math.abs(left) <= ring.perfect ? NOW : CORE, Math.abs(left) <= ring.perfect ? 2.4 : 1.6, 1)
    // Goes once around while it is held
    arc(ctx, x, y, reach.glow - 3, [-Math.PI / 2, -Math.PI / 2 + done * TURN], NOW, 3)
  }

  over(ctx: Ctx, t: number, next: number, held: Held | null, look: Look) {
    // The one to touch lies on top
    for (let i = this.rings.length - 1; i >= next; i--) {
      const ring = this.rings[i]!
      if (i !== held?.ring && t >= ring.opens) this.drawRing(ctx, ring, t, i - next, look)
    }
    if (held) this.drawHeld(ctx, held, t, look)
    for (const ending of this.endings) this.drawEnding(ctx, ending, t, look)
    this.motes.draw(ctx)
    this.drawHoming(ctx, look)
  }

  private drawHoming(ctx: Ctx, { x, y }: Look) {
    for (const { angle, reach, age, wait, ink } of this.homing) {
      if (age < wait) continue
      const share = (age - wait) / 0.5
      const left = reach * (1 - glide(share) * HOMING)
      dot(ctx, x + Math.cos(angle + share) * left, y + Math.sin(angle + share) * left, share > 0.6 ? 1 : 2, ink)
    }
  }

  private drawEnding(ctx: Ctx, ending: Ending, t: number, { x, y, reach, calm }: Look) {
    const { verdict, at, radius, ring } = ending
    const age = (t - at) / 1000 / FADES[verdict]
    if (age < 0 || age >= 1) return
    const rest = 1 - age
    if (verdict === 'perfect') {
      band(ctx, x, y, reach.glow - 2 - rest * 2, reach.glow + 2 + rest * 4, NOW, rest)
      if (!calm) this.drawRays(ctx, x, y, reach.glow, age)
      return
    }
    if (verdict === 'good') return band(ctx, x, y, reach.glow + age * 14 - 1, reach.glow + age * 14 + 1, LEAF, rest)
    if (verdict === 'ignored') return thorns(ctx, x, y, Math.max(6, radius * (1 - age * 0.3)), DUST, 0, rest * 0.6)
    if (verdict === 'startled') return thorns(ctx, x, y, radius + (calm ? 0 : glide(age) * 40), THORN_NEAR, ring, rest)
    if (calm) return band(ctx, x, y, radius - 1, radius + 1, DUST, rest * 0.7)
    this.drawPieces(ctx, x, y, radius, age, ring)
  }

  // A star of light, long at the four corners of the world
  private drawRays(ctx: Ctx, x: number, y: number, glow: number, age: number) {
    const [from, to] = [glow + 5 + glide(age) * 20, glow + 12 + glide(clamp(age * 1.8)) * 40]
    ctx.globalAlpha = 1 - age
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * TURN
      const long = i % 4 === 0 ? 1 : i % 2 ? 0.35 : 0.6
      const end = from + (to - from) * long
      bar(ctx, [x + Math.cos(angle) * from, y + Math.sin(angle) * from], [x + Math.cos(angle) * end, y + Math.sin(angle) * end], i % 4 ? '#ffe9a0' : NOW, i % 4 ? 1 : 3)
    }
    ctx.globalAlpha = 1
  }

  // It falls apart and drops
  private drawPieces(ctx: Ctx, x: number, y: number, radius: number, age: number, salt: number) {
    ctx.globalAlpha = 1 - age
    for (let i = 0; i < PIECES; i++) {
      const start = (i / PIECES) * TURN
      const fall = age * age * (30 + chance(i, salt) * 44)
      for (let part = 0; part < 7; part++) {
        const angle = start + part * 0.034
        dot(ctx, x + Math.cos(angle) * (radius + age * 4), y + Math.sin(angle) * (radius + age * 4) + fall, 2, DUST)
      }
    }
    ctx.globalAlpha = 1
  }
}

