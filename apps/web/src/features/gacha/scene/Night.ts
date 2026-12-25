import { clamp, type Ctx, type Sheet } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { chance } from '../../../stage/strokes'
import type { Art } from '../../../stage/art'
import type { View } from '../../../stage/view'
import { NARROW } from './layout'

const SKY = ['#0b1030', '#101a44', '#17275a', '#21386c', '#2f5078'] as const
const STARS = 90
const BANDS = [['#7ff0c8', 0.5], ['#4fc8b4', 0.42], ['#7aa8f0', 0.3], ['#d79af0', 0.24]] as const

export interface Sky { width: number; horizon: number; time: number; power: number }

// Stars first, then the moon, everything over the evening sky
export function drawNight(ctx: Ctx, art: Art, { width, horizon, time, power }: Sky) {
  if (power <= 0.02) return
  ctx.globalAlpha = power
  const row = horizon / SKY.length
  SKY.forEach((ink, i) => {
    ctx.fillStyle = ink
    ctx.fillRect(0, Math.floor(i * row), width, Math.ceil(row) + 1)
    // A torn edge instead of a line
    for (let x = 0; x < width; x += 2) if (i && chance(x, i) > 0.5) ctx.fillRect(x, Math.floor(i * row) - 1 - (x % 3), 2, 2)
  })
  const count = Math.round((STARS * width) / 480)
  for (let i = 0; i < count; i++) {
    const beat = 0.62 + Math.sin(time * (0.7 + chance(i, 4)) + i * 2.4) * 0.38
    const rises = clamp(power * 2 - chance(i, 5))
    ctx.globalAlpha = beat * rises
    ctx.fillStyle = i % 6 === 0 ? '#ffe9c0' : '#e6f0ff'
    const [x, y] = [Math.floor(chance(i, 1) * width), Math.floor(chance(i, 2) ** 1.3 * (horizon - 6))]
    ctx.fillRect(x, y, 1, 1)
    if (i % 9 === 0 && beat > 0.8) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) ctx.fillRect(x + dx, y + dy, 1, 1)
  }
  ctx.globalAlpha = 1
  if (!art.has('moon')) return
  // On a narrow sky the crest of the wave would hide it
  const [mx, my] = [Math.round(width * 0.76), Math.round(horizon * (width < NARROW ? 0.15 : 0.36))]
  drawGlow(ctx, mx, my, 58, [54, 66, 110], power)
  ctx.globalAlpha = power
  art.draw(ctx, 'moon', mx, my)
  ctx.globalAlpha = 1
}

// Curtains of cold light, the sky above Borealynx
export function drawAurora(ctx: Ctx, { width, horizon, time, power }: Sky) {
  if (power <= 0.02) return
  ctx.globalCompositeOperation = 'lighter'
  BANDS.forEach(([ink, strength], band) => {
    ctx.fillStyle = ink
    for (let x = 0; x < width; x += 2) {
      const wave = Math.sin(x / 47 + time * 0.36 + band * 1.7) + Math.sin(x / 19 - time * 0.24 + band) * 0.4
      const foot = horizon * (0.62 - band * 0.1) + wave * 13
      const high = Math.round((34 + Math.sin(x / 13 + time * 0.8 + band * 2) * 12 + chance(x >> 1, band) * 12) * power)
      // Four steps from the bright foot to the sky
      for (let step = 0; step < 4; step++) {
        ctx.globalAlpha = strength * power * (0.62 - step * 0.15)
        ctx.fillRect(x, Math.round(foot - (high * (step + 1)) / 4), 2, Math.ceil(high / 4))
      }
    }
  })
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

// Rows drawn one by one, deeper ones go in pairs
const highOf = (row: number) => (row < 14 ? 1 : 2)

// The ground has become water, the picture stands on its head in it
export function drawMirror(ctx: Ctx, glass: Sheet, { width, height }: View, line: number, power: number, time: number) {
  if (power <= 0.02) return
  // A canvas that reads itself row by row is slow
  glass.ctx.clearRect(0, 0, width, height)
  glass.ctx.drawImage(ctx.canvas, 0, 0)
  const rows = Math.round((height - line) * clamp(power * 1.3))
  ctx.save()
  for (let row = 0; row < rows; row += highOf(row)) {
    const high = highOf(row)
    const reach = row < 3 ? width * clamp(power * 1.6) : width
    const left = Math.round((width - reach) / 2)
    ctx.globalAlpha = 1
    ctx.fillStyle = row % 8 === 6 ? '#12295a' : '#0c1c40'
    ctx.globalAlpha = 0.86 * clamp(power * 1.4)
    ctx.fillRect(left, line + row, reach, high)
    const sway = Math.round(Math.sin(row * 0.5 + time * 2.1) * (0.4 + row * 0.028))
    ctx.globalAlpha = (0.66 - (row / height) * 0.9) * clamp(power * 1.2)
    if (ctx.globalAlpha > 0.03) ctx.drawImage(glass.canvas, left, Math.max(0, line - 1 - Math.round(row * 1.15)), reach, high, left + sway, line + row, reach, high)
  }
  for (let i = 0; i < 26; i++) {
    const [x, y] = [chance(i, 21) * width, line + 3 + chance(i, 22) * (rows - 3)]
    ctx.globalAlpha = clamp(Math.sin(time * (0.8 + chance(i, 23)) + i * 1.9)) * 0.7 * power
    ctx.fillStyle = '#bfe4ff'
    ctx.fillRect(Math.round(x), Math.round(y), 4 + (i % 5) * 2, 1)
  }
  ctx.restore()
}
