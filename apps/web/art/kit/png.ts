import { deflateSync } from 'node:zlib'

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  let crc = 0xffffffff
  for (const byte of body) crc = TABLE[(crc ^ byte) & 255]! ^ (crc >>> 8)
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4)
  return out
}

export class Canvas {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array
  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Uint8Array(width * height * 4)
  }
  set(x: number, y: number, [r, g, b]: readonly number[], alpha = 255) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.data.set([r!, g!, b!, alpha], (y * this.width + x) * 4)
  }
  get(x: number, y: number): [number, number, number, number] {
    const i = (y * this.width + x) * 4
    return [this.data[i]!, this.data[i + 1]!, this.data[i + 2]!, this.data[i + 3]!]
  }
  paste(source: Canvas, left: number, top: number, zoom = 1) {
    for (let y = 0; y < source.height * zoom; y++) for (let x = 0; x < source.width * zoom; x++) {
      const [r, g, b, a] = source.get(Math.floor(x / zoom), Math.floor(y / zoom))
      if (a) this.set(left + x, top + y, [r, g, b], a)
    }
  }
}

// Palette PNG when 256 colours are enough
export function encodePng({ width, height, data }: Canvas): Buffer {
  const palette = new Map<number, number>()
  const pixels = new Uint32Array(data.buffer, data.byteOffset, width * height)
  for (const pixel of pixels) if (!palette.has(pixel)) palette.set(pixel, palette.size)
  const header = (depth: number, type: number) => {
    const out = Buffer.alloc(13)
    out.writeUInt32BE(width, 0)
    out.writeUInt32BE(height, 4)
    out[8] = depth
    out[9] = type
    return out
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (palette.size > 256) {
    const raw = Buffer.alloc((width * 4 + 1) * height)
    for (let y = 0; y < height; y++) Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
    return Buffer.concat([signature, chunk('IHDR', header(8, 6)), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
  }
  // Transparent entries first keeps tRNS short
  const order = [...palette.keys()].sort((a, b) => (a >>> 24) - (b >>> 24))
  order.forEach((pixel, index) => palette.set(pixel, index))
  const colors = Buffer.from(order.flatMap((p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255]))
  const alphas = Buffer.from(order.map((p) => p >>> 24).filter((alpha) => alpha < 255))
  const depth = order.length <= 16 ? 4 : 8
  const stride = Math.ceil((width * depth) / 8)
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = palette.get(pixels[y * width + x]!)!
    const at = y * (stride + 1) + 1 + (depth === 8 ? x : x >> 1)
    raw[at]! |= depth === 8 ? index : x & 1 ? index : index << 4
  }
  return Buffer.concat([
    signature, chunk('IHDR', header(depth, 3)), chunk('PLTE', colors), ...(alphas.length ? [chunk('tRNS', alphas)] : []),
    chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}
