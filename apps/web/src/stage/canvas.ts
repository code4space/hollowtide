export type Ctx = CanvasRenderingContext2D
export type Spot = readonly [number, number]
export type RGB = readonly [number, number, number]
export interface Sheet { canvas: HTMLCanvasElement; ctx: Ctx }

export function makeSheet(width: number, height: number): Sheet {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16

export const pack = ([r, g, b]: RGB, alpha = 255) => ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0

// Fills a sheet pixel by pixel
export function paintPixels({ canvas, ctx }: Sheet, colorOf: (x: number, y: number) => number) {
  const image = ctx.createImageData(canvas.width, canvas.height)
  const pixels = new Uint32Array(image.data.buffer)
  for (let y = 0, i = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++, i++) pixels[i] = colorOf(x, y)
  ctx.putImageData(image, 0, 0)
}

export const rgbOf = (hex: string): RGB => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as RGB

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const glide = (t: number) => t * t * (3 - 2 * t)
// Where t stands between two moments
export const during = (t: number, from: number, to: number) => clamp((t - from) / (to - from))

// The same number for the same place, every time
export function chance(index: number, salt: number) {
  let h = Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export type Random = () => number
export function seeded(seed: number): Random {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
