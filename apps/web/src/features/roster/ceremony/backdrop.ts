import { bayer, css, loadPicture, makeSheet, type Ctx, type Rgb } from '../../diorama/canvas'
import { PAINTING } from '../../diorama/frame'
import { drawLamps } from '../../diorama/light'
import { PLACES, type DioramaPlace } from '../../diorama/places'
import { drawPlane, type View } from '../../diorama/view'
import type { RiteFrame } from './frame'

const SIDES = 300
const FRAMING = 230

// Below the painting the ground runs out into the dark
function sink(ctx: Ctx, width: number, from: number, to: number, deep: Rgb) {
  for (let y = from; y < to; y++) {
    const step = (y - from) / 48
    for (const [threshold, alpha] of [[1, 0.5], [2, 1]] as const) {
      ctx.fillStyle = css(deep, alpha)
      if (step * 2 >= threshold) ctx.fillRect(0, y, width, 1)
      else for (let x = 0; x < width; x++) if (step * 2 - threshold + 1 > bayer(x, y)) ctx.fillRect(x, y, 1, 1)
    }
  }
}

// The painted home as one still picture for this window
export async function paintPlace(place: DioramaPlace, { width, height, top }: RiteFrame, deep: Rgb) {
  const picture = await loadPicture(`/diorama/${place}.png`)
  const first = Math.max(0, top)
  const rows = Math.min(PAINTING.height, top + height) - first
  const view: View = {
    scale: 1, width, height: rows, top: first, gaze: 0,
    left: Math.round((PAINTING.width - width) / 2),
    pull: Math.round((Math.max(0, SIDES - width) / 2) * 0.35),
    inset: Math.round(Math.max(0, FRAMING - width) / 4) + 2,
  }
  const inner = makeSheet(width, rows)
  const lamps = PLACES[place].lamps ?? []
  for (const plane of ['back', 'mid', 'ground', 'front'] as const) {
    drawPlane(inner.ctx, picture, view, plane)
    drawLamps(inner.ctx, view, lamps, plane, 0)
  }
  const { canvas, ctx } = makeSheet(width, height)
  const above = first - top
  ctx.drawImage(inner.canvas, 0, above)
  // More sky and more ground than was painted
  if (above > 0) ctx.drawImage(inner.canvas, 0, 0, width, 1, 0, 0, width, above)
  const below = height - above - rows
  if (below > 0) {
    ctx.drawImage(inner.canvas, 0, rows - 1, width, 1, 0, above + rows, width, below)
    sink(ctx, width, above + rows - 26, height, deep)
  }
  return canvas
}

// Dusk that closes in from the edges, in steps
export function paintDusk({ width, height, x, y }: RiteFrame, [r, g, b]: Rgb) {
  const { canvas, ctx } = makeSheet(width, height)
  const image = ctx.createImageData(width, height)
  const [reachX, reachY] = [Math.max(86, width * 0.56), Math.max(80, height * 0.6)]
  for (let py = 0, i = 0; py < height; py++) for (let px = 0; px < width; px++, i += 4) {
    const far = Math.hypot((px - x) / reachX, (py - (y - 34)) / reachY)
    const low = Math.max(0, (py - y - 22) / 60)
    const step = Math.floor(Math.min(1, Math.max(0, far - 0.45) * 1.2 + low * 0.7) * 6 + bayer(px, py)) / 6
    image.data.set([r, g, b, Math.min(255, step * 235)], i)
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
