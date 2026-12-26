import type { Lights, Point } from './types'

const inkOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number]
const RINGS = 4
const STRENGTH = 0.42
// Neighbours never flicker together
const isLow = (flicker: number, i: number) => (flicker * 7 + i * 5) % 9 < 2

// Glass turns to light, and whatever is close to it catches some
export function paintLights(context: CanvasRenderingContext2D, { radius, reach, isGlass, colors }: Lights, spots: readonly Point[], flicker: number) {
  const inks = colors.map(inkOf)
  const shine = inks.at(-1)!
  spots.forEach(([cx, cy], n) => {
    const low = isLow(flicker, n)
    const [left, top, size] = [Math.round(cx) - reach, Math.round(cy) - reach, reach * 2 + 1]
    const area = context.getImageData(left, top, size, size)
    const { data } = area
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const far = Math.hypot(x - reach, y - reach)
      if (!data[i + 3] || far > reach) continue
      const under = [data[i]!, data[i + 1]!, data[i + 2]!] as const
      if (far <= radius && isGlass(...under)) {
        const heart = Math.hypot(x - reach + 1.5, y - reach + 1.5) / radius + (low ? 0.1 : 0)
        data.set(inks[Math.min(inks.length - 1, Math.floor(heart * inks.length))]!, i)
        continue
      }
      const power = (Math.ceil((1 - far / reach) * RINGS) / RINGS) * STRENGTH * (low ? 0.8 : 1)
      for (let c = 0; c < 3; c++) data[i + c] = 255 - ((255 - under[c]!) * (255 - shine[c]! * power)) / 255
    }
    context.putImageData(area, left, top)
  })
}
