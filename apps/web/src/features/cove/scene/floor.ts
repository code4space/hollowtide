import type { CornerId } from '@hollowtide/contracts'
import type { Atlas } from '../../hub/scene/atlas'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../hub/scene/canvas'
import type { RGB } from '../../hub/scene/data'
import { flicker, warmthAt } from '../../hub/scene/glow'
import { css, type Light } from '../../hub/scene/light'
import { DECK, FLAT, LAMPS } from '../coveMap'
import { LAND_ENDS, POOLS } from '../land'
import { SETTING } from './setting'

const FLOOR_TOP = 232
const CLIFF = [1640, 24] as const
const [TILE, STEPS] = [132, 5]
// High water in the cave mouth, until the lamps are lit
const FLOOD = { left: 1712, top: 288, width: 330, height: 182 }
const floodEdge = (y: number) => 20 + Math.sin(y / 15) * 7 + Math.sin(y / 6 + 2) * 3 + y * 0.09
const LEGS = Array.from({ length: 9 }, (_, i) => DECK.left + 40 + i * 62)
const HEAD_LEGS = Array.from({ length: 5 }, (_, i) => DECK.head + 12 + i * 54)
export const CLIFF_FEET = Array.from({ length: 9 }, (_, i) => [LAND_ENDS + 8 + (i % 3) * 4, 306 + i * 19, 16] as const)
export const LEG_FEET = [...LEGS.map((x) => [x, 452, 18] as const), ...HEAD_LEGS.map((x) => [x, 468, 18] as const)]

interface Patch { sheet: Sheet; x: number; y: number }
interface Ripple { x: number; y: number; age: number; wide: number }

// Ground, planks and pools. Everything here is in world coordinates.
export class Floor {
  private patches: Patch[] = []
  private water = new Map<string, Sheet>()
  private flood: Sheet = makeSheet(1, 1)
  private ripples: Ripple[] = []
  private light!: Light
  private open: readonly CornerId[] = []

  constructor(private readonly atlas: Atlas) {}

  relight(light: Light, open: readonly CornerId[]) {
    this.light = light
    this.open = open
    for (const [name, { rx, ry }] of Object.entries(POOLS)) this.water.set(name, this.poolOf(rx, ry, name === 'echo'))
    if (!open.includes('cave')) this.flood = this.floodOf()
    this.patches = light.lamps > 0 ? LAMPS.map((lamp) => this.patchOf(lamp.x, lamp.kind === 'lamp' ? lamp.y + 90 : lamp.y, lamp.reach)) : []
  }

  private poolOf(rx: number, ry: number, deep: boolean) {
    const { sea } = this.light.ink
    const sheet = makeSheet(rx * 2 + 1, ry * 2 + 1)
    paintPixels(sheet, (x, y) => {
      if (Math.hypot((x - rx) / rx, (y - ry) / ry) > 1) return 0
      const tone = (y / ry) * 1.7 + bayer(x, y) * 1.2 + (deep ? 2 : 0)
      const [r, g, b] = sea[Math.min(sea.length - 1, Math.floor(tone))]!
      return pack(r, g, b)
    })
    return sheet
  }

  private floodOf() {
    const { sea } = this.light.ink
    const sheet = makeSheet(FLOOD.width, FLOOD.height)
    paintPixels(sheet, (x, y) => {
      const deep = x - floodEdge(y)
      if (deep < 0) return 0
      const [r, g, b] = sea[Math.min(sea.length - 1, Math.floor(1.4 + Math.min(3.4, deep / 34) + bayer(x, y) * 1.1))]!
      return pack(r, g, b, deep < 9 && bayer(x, y) > deep / 9 ? 0 : 255)
    })
    return sheet
  }

  private drawFlood(ctx: Ctx, time: number) {
    const { left, top, height, width } = FLOOD
    ctx.drawImage(this.flood.canvas, left, top)
    ctx.fillStyle = css(this.light.ink.one[0] as RGB)
    const lap = Math.sin(time * 0.7) * 4
    ctx.globalAlpha = 0.8
    for (let y = 0; y < height; y += 2) if ((y * 7) % 11 < 8) ctx.fillRect(Math.round(left + floodEdge(y) + 5 - lap), top + y, 3, 1)
    for (let i = 0; i < 26; i++) {
      const glint = Math.sin(time * (0.6 + (i % 4) * 0.2) + i * 1.9)
      if (glint < 0.1) continue
      ctx.globalAlpha = 0.2 + glint * 0.35
      ctx.fillRect(left + 60 + ((i * 53) % (width - 70)), top + 8 + ((i * 31) % (height - 14)), Math.round(4 + glint * 10), 1)
    }
    ctx.globalAlpha = 1
  }

  // The same ground by firelight, cut to where it falls
  private patchOf(x: number, y: number, reach: number): Patch {
    const [width, height] = [reach * 2, Math.round(reach * 1.24)]
    const [left, top] = [x - reach, Math.round(y - height / 2)]
    const [sheet, mask] = [makeSheet(width, height), makeSheet(width, height)]
    sheet.ctx.translate(-left, -top)
    this.paint(sheet.ctx, true)
    sheet.ctx.setTransform(1, 0, 0, 1, 0, 0)
    paintPixels(mask, (px, py) => {
      const lit = warmthAt(SETTING, this.light, px + left, py + top)
      return pack(255, 255, 255, Math.round((Math.floor(lit * STEPS + bayer(px, py) * 0.95) / STEPS) * 235))
    })
    sheet.ctx.globalCompositeOperation = 'destination-in'
    sheet.ctx.drawImage(mask.canvas, 0, 0)
    return { sheet, x: left, y: top }
  }

  private paint(ctx: Ctx, warm: boolean) {
    const { atlas } = this
    atlas.draw(ctx, 'floor', 0, FLOOR_TOP, { warm })
    if (this.open.includes('jetty')) {
      for (let i = 0; i < DECK.tiles; i++) atlas.draw(ctx, 'deck', DECK.left + i * TILE, DECK.y, { warm })
      atlas.draw(ctx, 'jetty-head', DECK.head, DECK.headY, { warm })
    } else {
      atlas.draw(ctx, 'deck-broken', DECK.left, DECK.y, { warm })
      for (const i of [1, 3]) atlas.draw(ctx, 'deck', DECK.left + i * TILE + 24, DECK.y, { warm })
    }
    for (const { sprite, x, y, flip } of FLAT) atlas.draw(ctx, sprite, x, y, { flip, warm })
  }

  drawCliff(ctx: Ctx) {
    this.atlas.draw(ctx, 'cliff', ...CLIFF)
  }

  draw(ctx: Ctx, left: number, right: number, time: number) {
    if (right > LAND_ENDS) this.drawLegs(ctx)
    this.paint(ctx, false)
    if (!this.open.includes('cave') && right > FLOOD.left) this.drawFlood(ctx, time)
    ctx.globalAlpha = Math.min(1, flicker(time))
    for (const { sheet, x, y } of this.patches) if (x < right && x + sheet.canvas.width > left) ctx.drawImage(sheet.canvas, x, y)
    ctx.globalAlpha = 1
  }

  private drawLegs(ctx: Ctx) {
    const [first, last] = this.open.includes('jetty') ? [0, LEGS.length] : [2, 5]
    for (const x of LEGS.slice(first, last)) this.atlas.draw(ctx, 'jetty-leg', x, DECK.y + 90)
    if (this.open.includes('jetty')) for (const x of HEAD_LEGS) this.atlas.draw(ctx, 'jetty-leg', x, DECK.headY + 140)
  }

  ripple(x: number, y: number, wide = 1) {
    if (this.ripples.length < 24) this.ripples.push({ x, y, age: 0, wide })
  }

  step(dt: number) {
    for (const ripple of this.ripples) ripple.age += dt
    this.ripples = this.ripples.filter(({ age }) => age < 1.8)
  }

  // Calls back with the water as the only place to draw
  drawPools(ctx: Ctx, time: number, mirror: (y: number) => void) {
    for (const [name, pool] of Object.entries(POOLS)) {
      const { x, y, rx, ry } = pool
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, 7)
      ctx.clip()
      ctx.drawImage(this.water.get(name)!.canvas, x - rx, y - ry)
      ctx.globalAlpha = 0.3
      mirror(y)
      this.shine(ctx, pool, time)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  private shine(ctx: Ctx, { x, y, rx, ry }: (typeof POOLS)[keyof typeof POOLS], time: number) {
    ctx.fillStyle = css(this.light.ink.one[0] as RGB)
    for (let i = 0; i < 9; i++) {
      const glint = Math.sin(time * (0.7 + (i % 3) * 0.23) + i * 2.1)
      if (glint < 0.2) continue
      ctx.globalAlpha = glint > 0.75 ? 0.75 : 0.35
      ctx.fillRect(Math.round(x - rx * 0.7 + ((i * 29) % (rx * 1.4))), Math.round(y - ry * 0.4 + ((i * 5) % ry)), Math.round(2 + glint * 6), 1)
    }
    for (const ripple of this.ripples) {
      const share = ripple.age / 1.8
      ctx.globalAlpha = (1 - share) * 0.8
      ring(ctx, ripple.x, ripple.y, 4 + share * 30 * ripple.wide)
    }
  }
}

// A flat circle, dot by dot
export function ring(ctx: Ctx, x: number, y: number, radius: number, flat = 0.34) {
  const count = Math.max(10, Math.round(radius * 4))
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    ctx.fillRect(Math.round(x + Math.cos(angle) * radius), Math.round(y + Math.sin(angle) * radius * flat), 1, 1)
  }
}
