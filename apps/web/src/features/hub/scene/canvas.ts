export type Ctx = CanvasRenderingContext2D
export interface Sheet { canvas: HTMLCanvasElement; ctx: Ctx }

export function makeSheet(width: number, height: number): Sheet {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, width)
  canvas.height = Math.max(1, height)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16

// Fills a sheet pixel by pixel, colours packed as ABGR
export function paintPixels({ canvas, ctx }: Sheet, colorOf: (x: number, y: number) => number) {
  const image = ctx.createImageData(canvas.width, canvas.height)
  const pixels = new Uint32Array(image.data.buffer)
  for (let y = 0, i = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++, i++) pixels[i] = colorOf(x, y)
  ctx.putImageData(image, 0, 0)
}

export const pack = (r: number, g: number, b: number, alpha = 255) => ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0

export const packPalette = (palette: Uint8Array) =>
  Uint32Array.from({ length: palette.length / 3 + 1 }, (_, i) => (i ? pack(palette[i * 3 - 3]!, palette[i * 3 - 2]!, palette[i * 3 - 1]!) : 0))
