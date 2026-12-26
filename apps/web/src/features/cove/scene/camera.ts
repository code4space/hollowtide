import { COVE, type Point } from '../land'

export interface Lens { scale: number; width: number; height: number }
const LANDSCAPE = { width: 560, height: 250 }
const PORTRAIT = 256
// More than this is only sky
const TALLEST = 470

// Whole screen pixels for one drawn pixel, on sharp phones as well
export function lensFor(width: number, height: number, ratio = 1): Lens {
  const fine = Math.max(1, Math.round(ratio))
  const wide = Math.min(width / LANDSCAPE.width, height / LANDSCAPE.height) * fine
  const fit = width >= height ? (wide < fine * 2 ? Math.round(wide) : Math.floor(wide)) / fine : width < 640 ? 2 : Math.max(2, Math.round(width / PORTRAIT))
  const scale = Math.max(1, fit, Math.ceil(height / TALLEST))
  return { scale, width: Math.ceil(width / scale), height: Math.ceil(height / scale) }
}

const [FOLLOW, LEAD] = [2.6, 0.13]
// Sand to see under the feet
const TOES = 12
export interface Attention {
  // Something to keep in the middle
  focus?: number | null
  // The lowest feet to show, and how much of the picture is not covered
  feet?: number
  clear?: number
}
// Low screens look up, or the sea is gone
const eyeOf = (height: number) => height * (height < 300 ? 0.77 : 0.64)
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value))

export class Camera {
  lens: Lens = { scale: 1, width: 1, height: 1 }
  left = 0
  top = 0
  // Where the walker stands on the picture. The world moves in whole pixels around it.
  private across: number | null = null
  private down: number | null = null
  // Looks past the end of the sand while a text covers it
  private lift = 0

  frame(lens: Lens) {
    this.lens = lens
    this.across = this.down = null
  }

  // `heading` runs from -1 to 1
  follow([x, y]: Point, heading: number, limits: Point, dt: number, { focus = null, feet = y, clear = this.lens.height }: Attention = {}) {
    const { width } = this.lens
    const aim = focus === null ? width * (0.5 - heading * LEAD) : x - focus + width / 2
    const ease = 1 - Math.exp(-dt * FOLLOW)
    this.across = this.across === null ? aim : this.across + (aim - this.across) * ease
    const wanted = Math.round(x) - Math.round(this.across)
    this.left = clamp(wanted, limits[0], limits[1] - width)
    // At the end of the world the walker walks, not the picture
    if (this.left !== wanted) this.across = x - this.left
    const level = this.levelFor(y, ease)
    this.lift += (Math.max(0, feet + TOES - level - clear) - this.lift) * ease
    this.top = level + Math.round(this.lift)
  }

  private levelFor(y: number, ease: number) {
    const { height } = this.lens
    const [eye, lowest] = [eyeOf(height), Math.max(0, COVE.bottom - height)]
    this.down = this.down === null ? eye : this.down + (eye - this.down) * ease
    const wanted = Math.round(y) - Math.round(this.down)
    const level = clamp(wanted, Math.min(lowest, 60), lowest)
    if (level !== wanted) this.down = y - level
    return level
  }

  toWorld = (screenX: number, screenY: number): Point => [screenX / this.lens.scale + this.left, screenY / this.lens.scale + this.top]
  toScreen = (x: number, y: number): Point => [(Math.round(x) - this.left) * this.lens.scale, (Math.round(y) - this.top) * this.lens.scale]
}
