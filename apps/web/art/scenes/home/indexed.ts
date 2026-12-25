import { crc32, deflateSync } from 'node:zlib'
import type { RGB } from '../../kit/color.ts'
import type { Layer } from '../kit/layer.ts'

const LIMIT = 255
const WEIGHTS = [0.55, 1, 0.45]

type Tuple = number[]
interface Shade { tuple: Tuple; uses: number; near: number; home: number }

const gapOf = (a: Tuple, b: Tuple) => a.reduce((sum, value, i) => sum + WEIGHTS[i % 3]! * (value - b[i]!) ** 2, 0)

// One entry stands for a colour in every mood
function settle(shades: Shade[], count: number): Tuple[] {
  if (shades.length <= count) {
    shades.forEach((shade, i) => { shade.home = i })
    return shades.map(({ tuple }) => tuple)
  }
  const centers: Tuple[] = []
  let next = shades.reduce((a, b) => (b.uses > a.uses ? b : a))
  while (centers.length < count) {
    const home = centers.push([...next.tuple]) - 1
    let best = -1
    for (const shade of shades) {
      const gap = gapOf(shade.tuple, centers[home]!)
      if (gap < shade.near) Object.assign(shade, { near: gap, home })
      const score = shade.near * shade.uses ** 0.4
      if (score > best) [best, next] = [score, shade]
    }
  }
  for (let round = 0; round < 4; round++) {
    const sums = centers.map((center) => ({ total: center.map(() => 0), uses: 0 }))
    for (const shade of shades) {
      shade.near = Infinity
      centers.forEach((center, i) => {
        const gap = gapOf(shade.tuple, center)
        if (gap < shade.near) [shade.near, shade.home] = [gap, i]
      })
      const sum = sums[shade.home]!
      shade.tuple.forEach((value, i) => { sum.total[i]! += value * shade.uses })
      sum.uses += shade.uses
    }
    sums.forEach(({ total, uses }, i) => {
      if (uses) centers[i] = total.map((value) => Math.round(value / uses))
    })
  }
  return centers
}

export interface Joint { width: number; height: number; indices: Uint8Array; palettes: RGB[][] }

// Index 0 is empty
export function join(views: readonly Layer[]): Joint {
  const [first] = views as [Layer]
  const { width, height } = first
  const shades = new Map<string, Shade>()
  const keys: (string | undefined)[] = Array.from({ length: width * height })
  for (let i = 0; i < keys.length; i++) {
    if (!first.data[i * 4 + 3]) continue
    const tuple = views.flatMap(({ data }) => [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!])
    const key = tuple.join()
    keys[i] = key
    const known = shades.get(key)
    if (known) known.uses++
    else shades.set(key, { tuple, uses: 1, near: Infinity, home: 0 })
  }
  const centers = settle([...shades.values()], LIMIT)
  const indices = new Uint8Array(keys.length)
  keys.forEach((key, i) => { if (key) indices[i] = shades.get(key)!.home + 1 })
  const palettes = views.map((_, view) => centers.map((center) => center.slice(view * 3, view * 3 + 3) as RGB))
  return { width, height, indices, palettes }
}

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]
  size.writeUInt32BE(data.length)
  sum.writeUInt32BE(crc32(body))
  return Buffer.concat([size, body, sum])
}

// Rows stay unfiltered, the game reads indices from them
export function encodeIndexed({ width, height, indices }: Joint, shown: readonly RGB[]): Buffer {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 3], 8)
  const raw = Buffer.alloc((width + 1) * height)
  for (let y = 0; y < height; y++) raw.set(indices.subarray(y * width, (y + 1) * width), y * (width + 1) + 1)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('PLTE', Buffer.from([[0, 0, 0], ...shown].flat())),
    chunk('tRNS', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}
