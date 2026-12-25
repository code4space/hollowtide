import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { Layer } from '../scenes/kit/layer.ts'

// Reads back what art/kit/png.ts wrote, no other flavour of PNG
export function decode(file: string): Layer {
  const bytes = readFileSync(file)
  const parts = new Map<string, Buffer[]>()
  for (let at = 8; at < bytes.length;) {
    const size = bytes.readUInt32BE(at)
    const type = bytes.toString('latin1', at + 4, at + 8)
    parts.set(type, [...(parts.get(type) ?? []), bytes.subarray(at + 8, at + 8 + size)])
    at += size + 12
  }
  const head = parts.get('IHDR')![0]!
  const [width, height, depth, kind] = [head.readUInt32BE(0), head.readUInt32BE(4), head[8]!, head[9]!]
  const [inks, clear] = [parts.get('PLTE')?.[0], parts.get('tRNS')?.[0]]
  const raw = inflateSync(Buffer.concat(parts.get('IDAT')!))
  const stride = kind === 6 ? width * 4 : Math.ceil((width * depth) / 8)
  const layer = new Layer(width, height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const row = y * (stride + 1) + 1
    if (kind === 6) {
      const [r, g, b, a] = raw.subarray(row + x * 4)
      layer.set(x, y, [r!, g!, b!], a)
      continue
    }
    const index = depth === 8 ? raw[row + x]! : (raw[row + (x >> 1)]! >> (x & 1 ? 0 : 4)) & 15
    layer.set(x, y, [inks![index * 3]!, inks![index * 3 + 1]!, inks![index * 3 + 2]!], clear?.[index] ?? 255)
  }
  return layer
}
