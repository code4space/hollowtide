import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { inflateSync } from 'node:zlib'

const CELL = 96
const SHEETS = path.join(import.meta.dirname, '../../public/creatures')

// Reads only what encodePng writes: no filters
function alphaOf(file: string): (x: number, y: number) => number {
  const png = readFileSync(file)
  let [width, depth, type] = [0, 8, 6]
  let clear: Buffer = Buffer.alloc(0)
  const data: Buffer[] = []
  for (let at = 8; at < png.length;) {
    const [size, name] = [png.readUInt32BE(at), png.toString('latin1', at + 4, at + 8)]
    const body = png.subarray(at + 8, at + 8 + size)
    if (name === 'IHDR') [width, depth, type] = [body.readUInt32BE(0), body[8]!, body[9]!]
    if (name === 'tRNS') clear = Buffer.from(body)
    if (name === 'IDAT') data.push(body)
    at += size + 12
  }
  const raw = inflateSync(Buffer.concat(data))
  const stride = Math.ceil((width * (type === 6 ? 32 : depth)) / 8) + 1
  return (x, y) => {
    if (type === 6) return raw[y * stride + 1 + x * 4 + 3]!
    const index = depth === 8 ? raw[y * stride + 1 + x]! : (raw[y * stride + 1 + (x >> 1)]! >> (x & 1 ? 0 : 4)) & 15
    return clear[index] ?? 255
  }
}

function boxOf(alpha: (x: number, y: number) => number, row: number) {
  let [left, top, right, bottom] = [CELL, CELL, 0, 0]
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    if (alpha(x, y + row * CELL) < 128) continue
    left = Math.min(left, x)
    right = Math.max(right, x + 1)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y + 1)
  }
  return [left, top, right, bottom]
}

// Sleepers have portraits only
export const sheets = () => readdirSync(SHEETS).sort().map((sprite) => ({ sprite, file: path.join(SHEETS, sprite, 'sheet.png') })).filter(({ file }) => existsSync(file))

// Edges of the idle frame, front then back
export const bodies = () => Object.fromEntries(sheets().map(({ sprite, file }) => {
  const alpha = alphaOf(file)
  return [sprite, [boxOf(alpha, 0), boxOf(alpha, 1)]]
}))
