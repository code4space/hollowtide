import { loadForm, FRAME, type Form } from '../../ceremony/silhouette'
import { sheetOf } from '../../../../lib/art'
import { bayer, chance, css, loadPicture, makeSheet, type Ctx, type Rgb, type Sheet } from '../../../diorama/canvas'
import { drawHalo } from '../../../diorama/light'
import type { Glow } from '../../../../stage/looks/look'
import { hoop } from '../../../../stage/strokes'

const DEEP: Rgb = [12, 14, 44]
const MIDDLE: Rgb = [26, 42, 92]
const SHALLOW: Rgb = [44, 92, 132]
const INK: Rgb = [10, 9, 34]
const MOON: Rgb = [150, 196, 226]

const mix = (from: Rgb, to: Rgb, share: number) => from.map((value, at) => value + (to[at]! - value) * share) as unknown as Rgb

// Lit in the middle, dark at the banks, in steps
export function paintWater(width: number, height: number): HTMLCanvasElement {
  const { canvas, ctx } = makeSheet(width, height)
  const image = ctx.createImageData(width, height)
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    const far = Math.hypot((x - width / 2) / (width * 0.5), (y - height * 0.46) / (height * 0.62))
    const step = Math.floor(Math.max(0, 1.15 - far) * 6 + bayer(x, y)) / 6
    const ink = step < 0.5 ? mix(DEEP, MIDDLE, step * 2) : mix(MIDDLE, SHALLOW, Math.min(1, step - 0.5) * 1.3)
    image.data.set([...ink, 255], i)
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

// Which block of pixels melts into one, by how clear the water is
export const grainAt = (clarity: number) => (clarity < 0.3 ? 4 : clarity < 0.55 ? 3 : clarity < 0.8 ? 2 : 1)
export const swayAt = (clarity: number) => 0.5 + (1 - clarity) * 5

interface Pixels { form: Form; data: Uint8ClampedArray }
export async function loadShape(sprite: string): Promise<Pixels> {
  const [form, picture] = await Promise.all([loadForm(sprite), loadPicture(sheetOf(sprite))])
  const { ctx } = makeSheet(FRAME, FRAME)
  ctx.drawImage(picture, 0, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
  return { form, data: ctx.getImageData(0, 0, FRAME, FRAME).data }
}

// The later form under water: a dark blot at first, itself in the end
export class Shape {
  private readonly sheet: Sheet = makeSheet(FRAME, FRAME)
  private readonly image = this.sheet.ctx.createImageData(FRAME, FRAME)

  constructor(private readonly pixels: Pixels, private readonly glow: Glow) {}

  private solidAt(x: number, y: number) {
    return x >= 0 && x < FRAME && y >= 0 && y < FRAME && this.pixels.form.solid[y * FRAME + x] === 1
  }

  private paint(clarity: number, time: number) {
    const [grain, sway] = [grainAt(clarity), swayAt(clarity)]
    const thick = 0.5 + clarity * 0.6
    const colour = Math.max(0, (clarity - 0.5) / 0.5) * 0.72
    const { data } = this.image
    for (let y = 0, i = 0; y < FRAME; y++) {
      const shift = Math.round(Math.sin(y / 7 + time * 1.3) * sway + Math.sin(y / 2.7 - time * 2) * sway * 0.35)
      for (let x = 0; x < FRAME; x++, i += 4) {
        const [px, py] = [Math.floor((x + shift) / grain) * grain, Math.floor(y / grain) * grain]
        if (!this.solidAt(px, py) || bayer(x, y) > thick) {
          data[i + 3] = 0
          continue
        }
        const edge = !this.solidAt(px - grain, py) || !this.solidAt(px, py - grain)
        const at = (py * FRAME + px) * 4
        const own: Rgb = [this.pixels.data[at]!, this.pixels.data[at + 1]!, this.pixels.data[at + 2]!]
        const body = mix(INK, mix(own, SHALLOW, 0.22), colour)
        data.set([...(edge ? mix(body, this.glow.edge, 0.2 + clarity * 0.35) : body), 255], i)
      }
    }
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }

  draw(ctx: Ctx, x: number, y: number, clarity: number, time: number) {
    this.paint(clarity, time)
    ctx.drawImage(this.sheet.canvas, Math.round(x - FRAME / 2 - this.pixels.form.middle), Math.round(y - this.pixels.form.feet))
  }
}

export interface PoolLook { width: number; height: number; clarity: number; halo: Rgb; shape: Shape | null }

// Light that runs over the surface, one short dash at a time
function drawSurface(ctx: Ctx, { width, height, clarity }: PoolLook, time: number) {
  for (let row = 0; row < height / 5; row++) {
    const run = time * (0.25 + chance(row, 3) * 0.3) + chance(row, 4)
    const life = run - Math.floor(run)
    const seed = row * 53 + Math.floor(run)
    const length = 5 + chance(seed, 5) * 24 * (0.4 + row / (height / 5))
    ctx.fillStyle = css(MOON, Math.sin(life * Math.PI) * (0.2 + 0.4 * (1 - clarity * 0.6)))
    ctx.fillRect(Math.round(chance(seed, 6) * width - length / 2 + Math.sin(time + row) * 2), row * 5 + Math.floor(chance(seed, 7) * 4), Math.round(length), 1)
  }
}

const RINGS = 4
const RING_PACE = 0.16
// Rings that run out from the middle. Without a shape they are all there is
function drawRings(ctx: Ctx, { width, height, clarity, shape }: PoolLook, time: number) {
  const strength = shape ? 0.55 * (1 - clarity) + 0.12 : 0.55 + clarity * 0.4
  for (let ring = 0; ring < RINGS; ring++) {
    const share = (time * RING_PACE + ring / RINGS) % 1
    hoop({ ctx }, width / 2, height * 0.62, share * width * 0.42, css(MOON), { flat: 0.3, alpha: (1 - share) * strength })
  }
}

export function drawPool(ctx: Ctx, water: HTMLCanvasElement, look: PoolLook, time: number) {
  const { width, height, clarity, halo, shape } = look
  ctx.drawImage(water, 0, 0)
  drawHalo(ctx, width / 2, height * 0.5, 74, halo, 0.16 + clarity * 0.5)
  drawRings(ctx, look, time)
  shape?.draw(ctx, width / 2, height * 0.5 + 44, clarity, time)
  drawSurface(ctx, look, time)
}
