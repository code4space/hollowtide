import type { Art } from '../../../../stage/art'
import { clamp, glide, makeSheet, type Ctx, type RGB, type Sheet, type Spot } from '../../../../stage/canvas'
import { css, dimmed } from '../tierLight'
import { drawPool } from './ripples'
import { MIDDLE, ovalAt, reachAt, ROUNDS, SHAPES, type Build } from './well'

// A light that climbs the stair from below. Height is in rounds from the bottom
export interface Climb { color: RGB; height: number; power: number }

const LANTERN: RGB = [12, 40, 58]
const { sin, cos, PI, round, floor, max, min } = Math
// How wide the edge of the climbing light is, in rounds
const EDGE = 0.7
const KEPT = 6

const PALE = { from: 1.4, to: 4.4, lasts: 9, bits: 34, apart: 0.0052 }
// It comes out of the dark, and goes back into it
const PALLOR = ['#0f3150', '#1a4d6a', '#2f7088', '#5a9aa6', '#a4d0ca'] as const
const [SOONEST, LATEST] = [11, 26]

// Everything between the surface and the black at the bottom
export class Depth {
  private build: Build = 'wide'
  private readonly dyed = new Map<string, Sheet>()
  // Seconds until something pale passes, and since it came
  private wait = 6
  private passing: number | null = null
  private way: Spot = [0, 1]

  constructor(private readonly art: Art) {}

  look(build: Build) {
    if (build !== this.build) this.dyed.clear()
    this.build = build
  }

  // The steps in one colour, made when it is first seen
  private dyedIn(color: RGB): Sheet {
    const key = color.join()
    const known = this.dyed.get(key)
    if (known) return known
    const { at: [, , width, height], foot } = this.art.info(`lines-${this.build}`)
    const sheet = makeSheet(width, height)
    this.art.draw(sheet.ctx, `lines-${this.build}`, foot[0], foot[1])
    sheet.ctx.globalCompositeOperation = 'multiply'
    sheet.ctx.fillStyle = css(color)
    sheet.ctx.fillRect(0, 0, width, height)
    // What was empty stays empty
    sheet.ctx.globalCompositeOperation = 'destination-in'
    this.art.draw(sheet.ctx, `lines-${this.build}`, foot[0], foot[1])
    if (this.dyed.size >= KEPT) this.dyed.delete(this.dyed.keys().next().value!)
    this.dyed.set(key, sheet)
    return sheet
  }

  step(dt: number, still: boolean) {
    if (this.passing !== null) {
      this.passing += dt / PALE.lasts
      if (this.passing >= 1) this.passing = null
      return
    }
    if (still) return
    this.wait -= dt
    if (this.wait <= 0) this.passes()
  }
  // It comes from another side every time
  private passes() {
    this.passing = 0
    this.way = [this.way[0] + 0.37, -this.way[1]]
    this.wait = SOONEST + ((this.way[0] * 7.3) % 1) * (LATEST - SOONEST)
  }

  // Refracted, unless the water stands still
  drawWell(ctx: Ctx, x: number, y: number, time: number, sway: number) {
    const { sheet, at: [sx, sy, width, height], foot } = this.art.info(`well-${this.build}`)
    const image = this.art.sheet(sheet)
    const [left, top] = [round(x) - foot[0], round(y) - foot[1]]
    const shiftAt = (row: number) => round(sin(row * 0.19 + time * 1.5) * sway * (0.4 + row / height))
    let [from, shift] = [0, shiftAt(0)]
    for (let row = 1; row <= height; row++) {
      const next = row < height ? shiftAt(row) : NaN
      if (next === shift) continue
      ctx.drawImage(image, sx, sy + from, width, row - from, left + shift, top + from, width, row - from)
      from = row
      shift = next
    }
  }

  // Only as far down as the light has come
  private within(ctx: Ctx, x: number, y: number, rounds: number, paint: () => void) {
    if (rounds <= 0) return
    const { y: cy, rx, ry } = ovalAt(SHAPES[this.build], rounds >= ROUNDS ? 1 : reachAt(ROUNDS - rounds))
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, y + cy, rx, ry, 0, 0, PI * 2)
    ctx.clip()
    paint()
    ctx.restore()
  }

  drawClimb(ctx: Ctx, x: number, y: number, { color, height, power }: Climb, time: number) {
    if (power <= 0.02 || height <= 0) return
    const { foot } = this.art.info(`lines-${this.build}`)
    const { canvas } = this.dyedIn(color)
    const [left, top] = [round(x) - foot[0], round(y) - foot[1]]
    const pulse = 0.9 + sin(time * 2.4) * 0.1
    ctx.globalCompositeOperation = 'lighter'
    // Soft at its upper edge
    for (const [back, share] of [[0, 0.3], [EDGE / 2, 0.35], [EDGE, 0.55]] as const) this.within(ctx, x, y, height - back, () => {
      ctx.globalAlpha = clamp(power * share * pulse)
      ctx.drawImage(canvas, left, top)
    })
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    const { y: cy, rx, ry } = ovalAt(SHAPES[this.build], reachAt(max(1, ROUNDS - height)) * 0.94)
    drawPool(ctx, x, y + cy, rx, ry, dimmed(color, 0.36), power * 0.8)
    drawPool(ctx, x, y + MIDDLE, max(26, rx * 0.46), max(9, ry * 0.46), dimmed(color, 0.5), power * pulse)
  }

  // The water is lit from below, always
  drawLantern(ctx: Ctx, x: number, y: number, time: number, power: number) {
    const { y: cy, rx, ry } = ovalAt(SHAPES[this.build], 0.62)
    drawPool(ctx, x, y + cy, rx, ry, LANTERN, power * (0.72 + sin(time * 0.5) * 0.14))
  }

  // Long and pale, on its way around the shaft and out of sight
  drawPale(ctx: Ctx, x: number, y: number, time: number) {
    if (this.passing === null) return
    const share = this.passing
    const seen = min(1, share * 5, (1 - share) * 3)
    for (let i = PALE.bits - 1; i >= 0; i--) {
      const own = share - i * PALE.apart
      if (own <= 0) continue
      const [px, py] = this.swims(own, time)
      const along = (i + 2) / (PALE.bits + 1)
      const size = 1.25 - glide(own)
      const thick = max(1, sin(along ** 0.6 * PI) * 9 * size)
      const tone = PALLOR[max(0, floor(seen * (4.9 - (i / PALE.bits) ** 0.6 * 4)))]!
      if (i === 8 || i === 17) this.drawFins(ctx, x + px, y + py, thick, tone, time + i)
      ctx.fillStyle = tone
      for (let row = -round(thick * 0.4); row <= round(thick * 0.4); row++) {
        const half = round(thick * Math.sqrt(1 - (row / (thick * 0.4 + 0.6)) ** 2))
        ctx.fillRect(round(x + px) - half, round(y + py) + row, half * 2, 1)
      }
    }
  }
  // A round trip of its own, it does not follow the steps
  private swims(own: number, time: number): Spot {
    const { rx, ry } = ovalAt(SHAPES[this.build], reachAt(PALE.from + (PALE.to - PALE.from) * glide(own)))
    const angle = (this.way[0] + own * 0.8 * this.way[1]) * PI * 2
    const bend = 0.86 + sin(own * 34 - time * 0.8) * 0.07
    return [cos(angle) * rx * bend, MIDDLE + sin(angle) * ry * bend]
  }
  // Wide as sleeves
  private drawFins(ctx: Ctx, x: number, y: number, thick: number, tone: string, time: number) {
    ctx.fillStyle = tone
    for (const side of [-1, 1]) for (let k = 0; k < thick * 1.4; k++) ctx.fillRect(round(x + side * (thick * 0.7 + k)), round(y + sin(time * 2.4 + k * 0.4) * 1.6 + k * 0.3), 1, max(1, round((1 - k / (thick * 1.4)) * thick * 0.4)))
    ctx.globalAlpha = 1
  }
}
