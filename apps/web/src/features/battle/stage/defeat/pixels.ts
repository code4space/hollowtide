// Where a body falls apart, in creature pixels
export const FIELD = { side: 62, above: 60, below: 14, cell: 96 }
export const BOARD = { width: FIELD.cell + FIELD.side * 2, height: FIELD.cell + FIELD.above + FIELD.below }

export interface PixelBody {
  count: number
  // Place on the board
  x: Float32Array
  y: Float32Array
  rgb: Uint8Array
  // 0 to 1, always the same for one pixel
  luck: Float32Array
  left: number
  right: number
  top: number
  // First row below the feet
  ground: number
}

const SOLID = 100
// Cheap, even, and the same every time
export const luckOf = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}

// Reads one frame of 96 pixels
export function bodyFrom(data: ArrayLike<number>, cell = FIELD.cell): PixelBody | null {
  const spots: number[] = []
  for (let i = 0; i < cell * cell; i++) if (data[i * 4 + 3]! > SOLID) spots.push(i)
  if (!spots.length) return null
  const count = spots.length
  const body: PixelBody = {
    count, x: new Float32Array(count), y: new Float32Array(count), rgb: new Uint8Array(count * 3), luck: new Float32Array(count),
    left: Infinity, right: 0, top: Infinity, ground: 0,
  }
  spots.forEach((spot, i) => {
    const [x, y] = [(spot % cell) + FIELD.side, Math.floor(spot / cell) + FIELD.above]
    body.x[i] = x
    body.y[i] = y
    body.luck[i] = luckOf(x, y)
    for (let k = 0; k < 3; k++) body.rgb[i * 3 + k] = data[spot * 4 + k]!
    body.left = Math.min(body.left, x)
    body.right = Math.max(body.right, x)
    body.top = Math.min(body.top, y)
    body.ground = Math.max(body.ground, y + 1)
  })
  return body
}

type Color = readonly [number, number, number]
export type Put = (x: number, y: number, r: number, g: number, b: number) => void

// Opaque pixels only, nothing outside of the board
export function painter(pixels: Uint8ClampedArray): Put {
  return (x, y, r, g, b) => {
    const [px, py] = [Math.round(x), Math.round(y)]
    if (px < 0 || py < 0 || px >= BOARD.width || py >= BOARD.height) return
    const at = (py * BOARD.width + px) * 4
    pixels[at] = r
    pixels[at + 1] = g
    pixels[at + 2] = b
    pixels[at + 3] = 255
  }
}
export const mixed = (a: number, b: number, share: number) => a + (b - a) * share
export const toward = (put: Put, x: number, y: number, rgb: Uint8Array, i: number, [r, g, b]: Color, share: number) =>
  put(x, y, mixed(rgb[i * 3]!, r, share), mixed(rgb[i * 3 + 1]!, g, share), mixed(rgb[i * 3 + 2]!, b, share))
