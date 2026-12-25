export type Ctx = CanvasRenderingContext2D
export type Rgb = readonly [number, number, number]
export interface Sheet { canvas: HTMLCanvasElement; ctx: Ctx }

export function makeSheet(width: number, height: number): Sheet {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, width)
  canvas.height = Math.max(1, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16

export const css = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${alpha})`
export const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb

// The same number for the same place, every time
export function chance(index: number, salt: number) {
  let h = Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const pictures = new Map<string, Promise<HTMLImageElement>>()
export function loadPicture(src: string) {
  const known = pictures.get(src)
  if (known) return known
  const image = new Image()
  image.src = src
  const loading = image.decode().then(() => image)
  pictures.set(src, loading)
  loading.catch(() => pictures.delete(src))
  return loading
}
