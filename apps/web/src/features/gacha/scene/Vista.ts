import { loadArt, type Art } from '../../../stage/art'
import { clamp, during, glide, makeSheet, type Ctx, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import type { View } from '../../../stage/view'
import { BREATH } from '../show/script'
import { css } from './tierLight'
import { drawNight } from './Night'

const NIGHT = 'rgb(84 112 196)'
const HIGH = 15
// Where the old drop hangs, before the curl
const DROP: Spot = [-92, -88]

// A picture of the evening, seen by moonlight
function nightly(width: number, height: number, paint: (ctx: Ctx) => void): Sheet {
  const [sheet, shape] = [makeSheet(width, height), makeSheet(width, height)]
  for (const { ctx } of [sheet, shape]) paint(ctx)
  sheet.ctx.globalCompositeOperation = 'saturation'
  sheet.ctx.fillStyle = '#6a7690'
  sheet.ctx.fillRect(0, 0, width, height)
  sheet.ctx.globalCompositeOperation = 'multiply'
  sheet.ctx.fillStyle = NIGHT
  sheet.ctx.fillRect(0, 0, width, height)
  sheet.ctx.globalCompositeOperation = 'destination-in'
  sheet.ctx.drawImage(shape.canvas, 0, 0)
  sheet.ctx.globalCompositeOperation = 'source-over'
  return sheet
}

// The open sea at night. The wave takes one breath, it never breaks
export class Vista {
  // Asked for as soon as somebody of tier 8 is on the way
  static open = async () => new Vista(await loadArt('title'), await loadArt('glade'))

  private readonly wave: Sheet
  private readonly water: Sheet
  private readonly foot: Spot

  // The large wave is a picture of the title screen
  constructor(private readonly sea: Art, private readonly glade: Art) {
    const { at: [, , width, height], foot } = sea.info('wave')
    this.foot = foot
    this.wave = nightly(width, height, (ctx) => sea.draw(ctx, 'wave', foot[0], foot[1]))
    this.water = nightly(64, 230, (ctx) => sea.draw(ctx, 'water', 0, 0))
  }

  static shows = (share: number) => share >= BREATH.dark && share < 0.92
  // How black the picture is, for both cuts
  static dark = (share: number) => Math.max(1 - during(share, BREATH.dark, BREATH.dark + 0.08), during(share, 0.85, 0.91))

  private place({ width, height, tall }: View): { x: number; horizon: number } {
    return { x: Math.round(width / 2) + (tall ? 44 : 34), horizon: Math.round(height * (tall ? 0.56 : 0.66)) }
  }

  draw(ctx: Ctx, view: View, share: number, time: number) {
    const { x, horizon } = this.place(view)
    drawNight(ctx, this.glade, { width: view.width, horizon: horizon + 2, time, power: 1 })
    const lift = Math.round(HIGH * (glide(during(share, BREATH.lift, 0.52)) - 0.62 * glide(during(share, 0.54, 0.74))))
    this.drawWave(ctx, x, horizon, lift, share, time)
    for (let left = -((time * 2) % 64); left < view.width; left += 64) ctx.drawImage(this.water.canvas, Math.round(left), horizon)
    this.drawPath(ctx, view, horizon, time)
    this.drawDrop(ctx, x, horizon, lift, share)
    ctx.fillStyle = '#000'
    ctx.globalAlpha = clamp(Vista.dark(share))
    ctx.fillRect(0, 0, view.width, view.height)
    ctx.globalAlpha = 1
  }

  private drawWave(ctx: Ctx, x: number, horizon: number, lift: number, share: number, time: number) {
    const { canvas } = this.wave
    drawGlow(ctx, x + 10, horizon - 96, 110, [22, 34, 72], 1)
    ctx.drawImage(canvas, x - this.foot[0], horizon - this.foot[1] - lift + 8)
    const crest = this.sea.marks('wave', 'crest')
    const awake = during(share, BREATH.lift, 0.5)
    crest.forEach(([px, py], i) => {
      const shine = Math.sin(time * 2.2 - i * 0.5) * 0.5 + 0.5
      ctx.fillStyle = css([190 + 60 * shine * awake, 214 + 40 * shine * awake, 236])
      ctx.fillRect(x + px, horizon + py - lift + 8, shine * awake > 0.6 ? 2 : 1, 1)
    })
    // Light runs up along its muscles while it breathes in
    this.sea.marks('wave', 'flows').forEach(([px, py], i) => {
      if ((i * 7 + Math.floor(time * 26)) % 61 > 4) return
      ctx.globalAlpha = awake * 0.9
      ctx.fillStyle = '#a9d4ff'
      ctx.fillRect(x + px, horizon + py - lift + 8, 1, 1)
    })
    ctx.globalAlpha = 1
  }

  private drawPath(ctx: Ctx, view: View, horizon: number, time: number) {
    ctx.fillStyle = '#c9dcff'
    const middle = view.width * 0.76
    for (let i = 0; i < 40; i++) {
      const down = (i * 37) % 60
      ctx.globalAlpha = clamp(Math.sin(time * 1.4 + i * 2.1)) * 0.7
      ctx.fillRect(Math.round(middle + Math.sin(i * 5.3) * (4 + down * 0.35)), horizon + 3 + down, 3 + (i % 4), 1)
    }
    ctx.globalAlpha = 1
  }

  // It has hung there for forty years
  private drawDrop(ctx: Ctx, x: number, horizon: number, lift: number, share: number) {
    const fall = during(share, BREATH.drop, BREATH.rings) ** 2
    const [dx, dy] = [x + DROP[0], horizon + DROP[1] - lift * (1 - fall) + (24 - DROP[1]) * fall]
    if (fall < 1) {
      drawGlow(ctx, dx, dy, 14, [60, 96, 130], 0.5 + during(share, 0.5, BREATH.drop) * 0.5)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(dx - 1, Math.round(dy) - 1, 2, 3)
      return
    }
    for (let i = 0; i < 4; i++) {
      const run = during(share, BREATH.rings + i * 0.025, 1)
      if (run > 0) drawRing(ctx, dx, horizon + 24, run * 260, run * 34, '#e6f3ff', (1 - run) * 1.2)
    }
  }
}
