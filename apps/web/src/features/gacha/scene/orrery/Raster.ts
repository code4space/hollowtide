import { clamp, makeSheet, pack, rgbOf, type Ctx, type RGB, type Sheet } from '../../../../stage/canvas'
import { LEANS, MIDDLE, STANDS, type V3 } from './space'

const { sin, cos, ceil, abs, max, min, round, PI, floor, sqrt } = Math

const BRASS: readonly RGB[] = ['#1f1118', '#42261c', '#6d431f', '#9b6a28', '#c99238', '#e9bd58', '#fbe39a', '#fff8dc'].map(rgbOf)
const TONES = 14
const blend = (inks: readonly RGB[], share: number): RGB => {
  const at = clamp(share) * (inks.length - 1)
  const low = min(inks.length - 2, floor(at))
  return inks[low]!.map((c, i) => c + (inks[low + 1]![i]! - c) * (at - low)) as unknown as RGB
}
export type Tones = Uint32Array
// Light to dark in one material, dyed by the hour
export function tonesOf(inks: readonly RGB[], dye: RGB): Tones {
  return Uint32Array.from({ length: TONES }, (_, i) => pack(blend(inks, i / (TONES - 1)).map((c, k) => round((c * dye[k]!) / 255)) as unknown as RGB))
}
export const brassTones = (dye: RGB) => tonesOf(BRASS, dye)

// From the sky, over the left shoulder
const LIGHT: V3 = [-0.46, 0.74, 0.49]
const SHINE: V3 = [-0.25, 0.59, 0.77]
const toneAt = (tones: Tones, share: number) => tones[clamp(floor(share * TONES), 0, TONES - 1)]!

export interface Band {
  middle: V3
  radius: number
  // Half of its width, and how thick it is
  half: number
  deep: number
  // It turns around the first, and is counted from the second
  axis: V3
  from: V3
  // How bright its inner line glows, and in which colour
  lit: number
  glow: number
  // Share of the ring that has broken off
  gap?: number
  // Marks all around
  ticks: number
  // The small sun shines on its inner side
  warm: number
  // Somebody falls through it, so half of it lies before them
  parts?: boolean
}
// Things that are nearer look a little larger
const FAR = 640
const OVERLAP = 1.3
const FARTHEST = -1e6
const FADES = 90

// The same few circles again and again
const circles = new Map<number, Float32Array>()
function circleOf(steps: number): Float32Array {
  const known = circles.get(steps)
  if (known) return known
  const made = Float32Array.from({ length: steps * 2 }, (_, i) => (i % 2 ? sin : cos)(((i >> 1) / steps) * PI * 2))
  // A page that changes its size needs others
  if (circles.size > 40) circles.clear()
  circles.set(steps, made)
  return made
}

interface Picture { sheet: Sheet; image: ImageData; pixels: Uint32Array }
function pictureOf(width: number, height: number): Picture {
  const sheet = makeSheet(width, height)
  const image = sheet.ctx.createImageData(sheet.canvas.width, sheet.canvas.height)
  return { sheet, image, pixels: new Uint32Array(image.data.buffer) }
}

// Brass rings and small worlds, dot by dot, the nearest one wins
export class Raster {
  private readonly back: Picture
  // Whatever passes before somebody in the middle, once it is asked for
  private front: Picture | null = null
  private readonly depth: Float32Array
  readonly width: number
  readonly height: number

  // The ground before the door lies on x, y
  constructor(width: number, height: number, private readonly x: number, private readonly y: number) {
    this.back = pictureOf(width, height)
    this.width = this.back.sheet.canvas.width
    this.height = this.back.sheet.canvas.height
    this.depth = new Float32Array(this.width * this.height)
  }

  clear(parted: boolean) {
    this.front = parted ? (this.front ?? pictureOf(this.width, this.height)) : null
    this.back.pixels.fill(0)
    this.front?.pixels.fill(0)
    this.depth.fill(FARTHEST)
  }

  private plot(px: number, py: number, depth: number, color: number, z: number) {
    const x = round(px) + this.x
    const y = round(py) + this.y
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    const i = y * this.width + x
    if (this.depth[i]! > depth) return
    this.depth[i] = depth
    const { back, front } = this
    if (!front) return void (back.pixels[i] = color)
    front.pixels[i] = z > 0 ? color : 0
    back.pixels[i] = z > 0 ? 0 : color
  }

  band({ middle: [mx, my, mz], radius, half, deep, axis: [nx, ny, nz], from: [ux, uy, uz], lit, glow, gap = 0, ticks, warm, parts = false }: Band, tones: Tones) {
    const [vx, vy, vz] = [ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux]
    const [ndown, ndepth] = [nz * LEANS - ny * STANDS, ny * LEANS + nz * STANDS]
    const side = ndepth >= 0 ? 1 : -1
    const sideLight = side * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2])
    const across = max(1, ceil(2 * half * max(abs(nx), abs(ndown)) * 1.15))
    const steps = ceil(radius * PI * 2 * OVERLAP)
    const last = steps * (1 - gap)
    const circle = circleOf(steps)
    const [left, top, base] = [mx, MIDDLE - my * STANDS + mz * LEANS, my * LEANS + mz * STANDS]
    // Plain numbers from here on, this runs for every dot
    for (let i = 0; i < last; i++) {
      const c = circle[i * 2]!
      const s = circle[i * 2 + 1]!
      const ex = ux * c + vx * s
      const ey = uy * c + vy * s
      const ez = uz * c + vz * s
      const down = ez * LEANS - ey * STANDS
      const near = ey * LEANS + ez * STANDS
      const turn = (i / steps) * ticks
      const isTick = ticks > 0 && turn - floor(turn) < 0.2
      const isInner = near < 0
      const facing = isInner ? -1 : 1
      const shine = max(0, facing * (ex * SHINE[0] + ey * SHINE[1] + ez * SHINE[2])) ** 18 * 0.42
      const day = max(0, facing * (ex * LIGHT[0] + ey * LIGHT[1] + ez * LIGHT[2]))
      const r = isInner ? radius - deep : radius
      // Air lies between the eye and the far side of a large ring
      const far = clamp(-(r * near) / FADES, 0, 1) * 0.2
      const tone = (isInner ? 0.24 + warm * 0.32 + day * 0.12 + shine : 0.12 + day * 0.44 + shine) - far
      for (let k = 0; k <= across; k++) {
        const share = (k / across) * 2 - 1
        const off = share * half
        const depth = r * near + off * ndepth
        const size = 1 + depth / FAR
        const isLine = abs(share) < (lit > 0.3 ? 0.8 : 0.34)
        const edge = abs(share) > 0.82 ? 0.14 : isLine ? -0.1 : isTick && share * side > 0 ? -0.22 : 0
        const color = isLine && lit > 0.3 ? glow : toneAt(tones, tone + edge)
        this.plot(left + (r * ex + off * nx) * size, top + (r * down + off * ndown) * size, base + depth, color, parts ? mz + r * ez : 0)
      }
      const thick = max(1, ceil(deep * max(abs(ex), abs(down)) * 1.15))
      const flat = 0.2 + max(0, sideLight) * 0.46 + (isTick ? -0.2 : 0) - far
      for (let k = 0; k <= thick; k++) {
        const reach = radius - (k / thick) * deep
        const depth = reach * near + side * half * ndepth
        const size = 1 + depth / FAR
        this.plot(left + (reach * ex + side * half * nx) * size, top + (reach * down + side * half * ndown) * size, base + depth + 0.2, lit > 0.7 && k === thick ? glow : toneAt(tones, flat + (k === 0 ? 0.16 : 0)), parts ? mz + reach * ez : 0)
      }
    }
  }

  // Lit from the small sun in the middle as much as from the sky
  ball([bx, by, bz]: V3, radius: number, sun: V3, tones: Tones, bands: number) {
    const [toX, toY, toZ] = [sun[0] - bx, sun[1] - by, sun[2] - bz]
    const long = sqrt(toX * toX + toY * toY + toZ * toZ) || 1
    const [px, py, depth] = [bx, MIDDLE - by * STANDS + bz * LEANS, by * LEANS + bz * STANDS]
    const size = radius * (1 + depth / FAR)
    const reach = ceil(size)
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const [x, y] = [dx / size, dy / size]
      const rest = 1 - x * x - y * y
      if (rest < 0) continue
      const z = sqrt(rest)
      // Back from the look of the player into the room
      const [wy, wz] = [z * LEANS - y * STANDS, y * LEANS + z * STANDS]
      const warm = max(0, (x * toX + wy * toY + wz * toZ) / long)
      const day = max(0, x * LIGHT[0] + wy * LIGHT[1] + wz * LIGHT[2])
      const stripe = bands ? sin((wy + x * 0.24) * bands) * 0.09 : 0
      this.plot(px + dx, py + dy, depth + z * size, toneAt(tones, 0.12 + warm * 0.5 + day * 0.34 + stripe), 0)
    }
  }

  // Every dot is in its place
  seal() { for (const picture of [this.back, this.front]) picture?.sheet.ctx.putImageData(picture.image, 0, 0) }
  flush(ctx: Ctx, x: number, y: number, side: 'back' | 'front' = 'back') {
    const picture = this[side]
    if (picture) ctx.drawImage(picture.sheet.canvas, round(x) - this.x, round(y) - this.y)
  }
}
