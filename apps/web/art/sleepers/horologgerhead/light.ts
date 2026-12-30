import { hex } from '../../kit/color.ts'
import { mix, spread } from '../../scenes/kit/color.ts'
import { Layer, type Point } from '../../scenes/kit/layer.ts'

const TAU = Math.PI * 2
const [GOLD, PALE, DEEP] = [hex('#ffd36a'), hex('#fff6cf'), hex('#d8893a')]
const NUMBERS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const STROKES: Record<string, { w: number; lines: [Point, Point][] }> = {
  I: { w: 5, lines: [[[2, 0], [2, 18]]] },
  V: { w: 12, lines: [[[0, 0], [5, 18]], [[10, 0], [5, 18]]] },
  X: { w: 12, lines: [[[0, 0], [10, 18]], [[10, 0], [0, 18]]] },
}

// The hour itself, over the whole stage. In the wide one the team stands between the numbers
export const SPANS = { halo: 320, 'halo-wide': 640 }
export function halo(span: number) {
  const layer = new Layer(span, span)
  const middle = span / 2
  const size = span / 320
  const rim = middle - 3
  const ring = (radius: number, thick: number, ink = GOLD) => layer.fill(0, 0, span - 1, span - 1, (x, y) => (Math.abs(Math.hypot(x + 0.5 - middle, y + 0.5 - middle) - radius) < thick / 2 ? ink : undefined))
  ring(rim, 2 * size)
  ring(rim - 7 * size, 4 * size, PALE)
  ring(rim - 45 * size, 1.6 * size, DEEP)
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * TAU
    const at = (inward: number): Point => [middle + Math.sin(angle) * (rim - inward * size), middle - Math.cos(angle) * (rim - inward * size)]
    if (i % 5) layer.line([at(13), at(10)], DEEP, size)
    else layer.line([at(17), at(9)], PALE, 3 * size)
  }
  NUMBERS.forEach((number, i) => {
    const angle = (i / 12) * TAU
    const wide = [...number].reduce((sum, letter) => sum + STROKES[letter]!.w, 0) - 2
    let left = middle + Math.sin(angle) * (rim - 31 * size) - (wide * size) / 2
    const top = middle - Math.cos(angle) * (rim - 31 * size) - 9 * size
    for (const letter of number) {
      const { w, lines } = STROKES[letter]!
      for (const line of lines) layer.line(line.map(([x, y]): Point => [left + x * size, top + y * size]), i === 4 ? DEEP : GOLD, 2 * size)
      left += w * size
    }
  })
  return layer
}
// Turns around the middle of its lower end, 12 above the edge
export const HANDS = { hand: 150, 'hand-wide': 286 }
export function hand(length: number) {
  const wide = 28
  const layer = new Layer(wide, length)
  const [x, foot] = [wide / 2, length - 12]
  layer.poly([[x - 3, foot + 10], [x + 3, foot + 10], [x + 2, 60], [x - 2, 60]], GOLD)
  layer.ellipse(x, 48, 10, 13, GOLD)
  layer.ellipse(x, 48, 5, 8, [0, 0, 0])
  layer.poly([[x - 5, 38], [x, 1], [x + 5, 38]], PALE)
  layer.ellipse(x, foot, 8, 8, PALE)
  layer.ellipse(x, foot, 3, 3, DEEP)
  for (let y = 40; y < 57; y++) for (let px = 0; px < wide; px++) if (layer.has(px, y) && layer.color(px, y).every((c) => c === 0)) layer.set(px, y, [0, 0, 0], 0)
  layer.rim(hex('#ffffff'), DEEP, 0.5)
  return layer
}

// What it has held between its jaws for forty years
export function hour() {
  const size = 40
  const layer = new Layer(size, size)
  const c = size / 2
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU
    layer.line([[c + Math.cos(angle) * 11, c + Math.sin(angle) * 11], [c + Math.cos(angle) * (i % 3 ? 14 : 18), c + Math.sin(angle) * (i % 3 ? 14 : 18)]], i % 3 ? DEEP : GOLD, 1)
  }
  const ramp = spread(5, '#ff9d3c', '#ffcf52', '#fff3b0', '#ffffff')
  layer.ellipse(c, c, 9, 9, (x, y) => ramp[Math.max(0, 4 - Math.floor(Math.hypot(x - c + 1.5, y - c + 1.5) / 2.2))])
  return layer
}

// Where one weather ends and the next one shows through
export const GRAIN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export function front() {
  const [wide, high, soft] = [256, 200, 44]
  const layer = new Layer(wide, high)
  layer.fill(0, 0, wide - 1, high - 1, (x, y) => {
    const edge = 226 + Math.sin(y / 17) * 9 + Math.sin(y / 6.1) * 3
    return (edge - x) / soft > GRAIN[(y % 4) * 4 + (x % 4)]! / 16 ? [255, 255, 255] : undefined
  })
  return layer
}

// Teeth, a spring, a screw: what flies when a clock is stopped by force
export const BIT = 16
export function bits() {
  const layer = new Layer(BIT * 4, BIT)
  const [brass, dark, steel] = [spread(4, '#5a3428', '#b5722f', '#f0b04a', '#ffe9a0'), hex('#3a1c2c'), spread(3, '#3f4a7c', '#8fa0cc', '#e6f1ff')]
  const cog = (x: number, r: number, teeth: number) => {
    for (let i = 0; i < teeth; i++) layer.ellipse(x + Math.cos((i / teeth) * TAU) * r, 8 + Math.sin((i / teeth) * TAU) * r, 1.6, 1.6, brass[1]!)
    layer.ellipse(x, 8, r, r, (px, py) => (Math.hypot(px - x, py - 8) < r * 0.4 ? undefined : brass[px + py < x + 8 ? 3 : 2]))
  }
  cog(8, 5.4, 9)
  cog(24, 3.8, 7)
  for (let i = 0; i <= 26; i++) layer.dot(40 + Math.sin((i / 26) * TAU * 3) * 4, 1 + i * 0.52, steel[i % 3]!)
  layer.rect(54, 2, 5, 3, steel[1]!)
  layer.rect(56, 5, 2, 9, steel[2]!)
  layer.outline(mix(dark, steel[0]!, 0.2))
  return layer
}
