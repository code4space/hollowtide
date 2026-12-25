import { hex, type RGB } from '../../kit/color.ts'
import { clamp, type V3 } from '../../kit/math.ts'
import type { Canvas } from '../../kit/png.ts'

// Dark to light
export type Ramp = readonly RGB[]

const linear = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
})
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

const pack = ([r, g, b]: RGB) => (r << 16) | (g << 8) | b
const labs = new Map<number, V3>()

function toLab(rgb: RGB): V3 {
  const key = pack(rgb)
  const known = labs.get(key)
  if (known) return known
  const [r, g, b] = rgb.map((c) => linear[c]!) as V3
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const lab: V3 = [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
  labs.set(key, lab)
  return lab
}

function fromLab([L, a, b]: V3): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.round(clamp(gamma(Math.max(0, c))) * 255)) as RGB
}

// Steps keep mixed colours few
const STEPS = 24
const mixes = new Map<number, RGB>()
export function mix(from: RGB, to: RGB, amount: number): RGB {
  const step = Math.round(clamp(amount) * STEPS)
  if (step === 0) return from
  if (step === STEPS) return to
  const key = (pack(from) * 2 ** 24 + pack(to)) * 32 + step
  const known = mixes.get(key)
  if (known) return known
  const [a, b] = [toLab(from), toLab(to)]
  const mixed = fromLab([0, 1, 2].map((i) => a[i]! + ((b[i]! - a[i]!) * step) / STEPS) as V3)
  mixes.set(key, mixed)
  return mixed
}

export const tones = (...colors: string[]): RGB[] => colors.map(hex)

export function spread(count: number, ...colors: string[]): RGB[] {
  const stops = colors.map(hex)
  return Array.from({ length: count }, (_, i) => {
    const at = (i / (count - 1)) * (stops.length - 1)
    const low = Math.min(Math.floor(at), stops.length - 2)
    return mix(stops[low]!, stops[low + 1]!, at - low)
  })
}

export const tint = (ramp: Ramp, color: string, amount: number): RGB[] => ramp.map((tone) => mix(tone, hex(color), amount))

export const pick = (ramp: Ramp, tone: number): RGB => ramp[clamp(Math.floor(tone * ramp.length), 0, ramp.length - 1)]!

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16

// Flat bands, dithered only where they meet
export function dither(ramp: Ramp, tone: number, x: number, y: number, soft = 0.7): RGB {
  const at = clamp(tone) * (ramp.length - 1)
  const low = Math.min(Math.floor(at), ramp.length - 2)
  const part = (at - low - 0.5) / soft + 0.5
  return ramp[part > bayer(x, y) ? low + 1 : low]!
}

const distance = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + 2 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2

// Settles a finished scene on a small palette of its own colours
export function limitPalette(canvas: Canvas, count: number) {
  const { data } = canvas
  const uses = new Map<number, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const key = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!
    uses.set(key, (uses.get(key) ?? 0) + 1)
  }
  const colors = [...uses].map(([key, weight]) => {
    const rgb: RGB = [key >> 16, (key >> 8) & 255, key & 255]
    return { key, rgb, weight, lab: toLab(rgb), near: Infinity, home: 0 }
  })
  if (colors.length <= count) return
  const centers: V3[] = []
  let next = colors.reduce((a, b) => (b.weight > a.weight ? b : a))
  while (centers.length < count) {
    const home = centers.push(next.lab) - 1
    let best = -1
    for (const color of colors) {
      const gap = distance(color.lab, centers[home]!)
      if (gap < color.near) Object.assign(color, { near: gap, home })
      const score = color.near * Math.sqrt(color.weight)
      if (score > best) [best, next] = [score, color]
    }
  }
  for (let round = 0; round < 5; round++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const color of colors) {
      color.near = Infinity
      centers.forEach((center, i) => {
        const gap = distance(color.lab, center)
        if (gap < color.near) [color.near, color.home] = [gap, i]
      })
      const sum = sums[color.home]!
      for (let i = 0; i < 3; i++) sum[i]! += color.lab[i]! * color.weight
      sum[3]! += color.weight
    }
    sums.forEach(([L, a, b, weight], i) => {
      if (weight) centers[i] = [L! / weight, a! / weight, b! / weight]
    })
  }
  const settled = centers.map(fromLab)
  const homes = new Map(colors.map(({ key, home }) => [key, settled[home]!]))
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) data.set(homes.get((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!)!, i)
  }
}
