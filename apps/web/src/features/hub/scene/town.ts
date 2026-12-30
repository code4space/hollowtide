import type { Atlas } from './atlas'
import { makeSheet, type Ctx, type Sheet } from './canvas'
import type { Spot } from './data'
import { drawGlow, FIRELIGHT } from './glow'
import { css, type Light } from './light'
import type { Particles } from './particles'
import { seeded, type Random } from '../../../life/random'

interface Pane { x: number; y: number; width: number; height: number; lit: number; dark: number; beat: number }

export const TOWN_FOOT = 248

const panesOf = (marks: readonly Spot[], random: Random): Pane[] =>
  Array.from({ length: marks.length / 2 }, (_, i) => {
    const [[x, y], [width, height]] = [marks[i * 2]!, marks[i * 2 + 1]!]
    // Everyone lights up and goes to bed at their own time
    return { x, y, width, height, lit: 17.2 + random() * 1.9, dark: random() < 0.34 ? 30 : 21.8 + random() * 3.4, beat: random() * 9 }
  })

const GLOW_ROOM = 28
const REPAINT = 0.45
// Large panes show their frame and a brighter lower half
const LARGE = 5

interface Shown { panes: Sheet; glows: Sheet; at: number }

export class Windows {
  private readonly panes: Record<string, Pane[]>
  private readonly shown: Record<string, Shown> = {}

  constructor(private readonly atlas: Atlas) {
    const random = seeded(23)
    this.panes = Object.fromEntries(['town', 'house', 'ferry-back'].map((name) => [name, panesOf(atlas.marks(name, 'panes'), random)]))
    for (const name of ['house', 'ferry-back']) for (const pane of this.panes[name]!) Object.assign(pane, { lit: 17.3, dark: 31 })
  }

  draw(ctx: Ctx, name: string, x: number, y: number, light: Light, time: number) {
    if (light.lamps <= 0) return
    const { at: [, , width, height], foot } = this.atlas.info(name)
    const shown = (this.shown[name] ??= { panes: makeSheet(width + GLOW_ROOM * 2, height + GLOW_ROOM * 2), glows: makeSheet(width + GLOW_ROOM * 2, height + GLOW_ROOM * 2), at: -1 })
    if (shown.at < 0 || Math.abs(time - shown.at) > REPAINT) this.paint(name, shown, foot, light, time)
    const [left, top] = [x - foot[0] - GLOW_ROOM, y - foot[1] - GLOW_ROOM]
    ctx.drawImage(shown.panes.canvas, left, top)
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.5 * light.lamps
    ctx.drawImage(shown.glows.canvas, left, top)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  private paint(name: string, shown: Shown, foot: Spot, light: Light, time: number) {
    const { panes, glows } = shown
    shown.at = time
    for (const { canvas, ctx } of [panes, glows]) ctx.clearRect(0, 0, canvas.width, canvas.height)
    const [pane, bright, frame] = light.ink.pane.map((color) => css(color)) as [string, string, string]
    const evening = light.hour < 8 ? light.hour + 24 : light.hour
    for (const { x, y, width, height, lit, dark, beat } of this.panes[name]!) {
      if (evening < lit || evening >= dark) continue
      const { ctx } = panes
      const [left, top] = [x + foot[0] + GLOW_ROOM, y + foot[1] + GLOW_ROOM]
      ctx.fillStyle = Math.sin(time * 0.7 + beat) > 0.94 ? bright : pane
      ctx.fillRect(left, top, width, height)
      if (width > LARGE) {
        ctx.fillStyle = bright
        ctx.fillRect(left + 1, top + height - Math.ceil(height / 3), width - 2, Math.ceil(height / 3) - 1)
        ctx.fillStyle = frame
        ctx.fillRect(left + Math.floor(width / 2), top, 1, height)
        ctx.fillRect(left, top + Math.floor(height / 2), width, 1)
      }
      drawGlow(glows.ctx, left + width / 2, top + height / 2, width > LARGE ? 26 : 8, FIRELIGHT, 1)
    }
  }
}

export class Chimneys {
  private wait = 0

  constructor(private readonly spots: readonly Spot[], private readonly random: Random) {}

  step(dt: number, bits: Particles) {
    this.wait -= dt
    if (this.wait > 0 || !this.spots.length) return
    this.wait = 0.9 / this.spots.length + this.random() * 0.3
    const [x, y] = this.spots[Math.floor(this.random() * this.spots.length)]!
    bits.puffOf(x + 1, y, 1)
  }
}
