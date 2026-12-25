import { mix, pick, type Ramp } from '../kit/color.ts'
import type { Layer, Point } from '../kit/layer.ts'
import { rock } from '../kit/nature.ts'
import { sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

// `lift` 1 is the same crystal, singing
function shard(layer: Layer, ramp: Ramp, dark: Mood['ink'], [x, y]: Point, tall: number, wide: number, lean: number, lift: number) {
  const top: Point = [x + lean, y - tall]
  const [left, right] = [x - wide / 2, x + wide / 2]
  const shoulder = tall * 0.78
  const [sl, sr, sm]: Point[] = [[left + lean * 0.78, y - shoulder], [right + lean * 0.78, y - shoulder + wide * 0.2], [x + wide * 0.1 + lean * 0.78, y - shoulder + wide * 0.34]] as [Point, Point, Point]
  const tone = (base: number) => mix(pick(ramp, base + lift * 0.3), dark, lift ? 0 : 0.18)
  layer.poly([[left, y], sl!, sm!, [x + wide * 0.1, y]], (_x, py) => tone(0.62 + (y - py) / tall * 0.24))
  layer.poly([[x + wide * 0.1, y], sm!, sr!, [right, y]], (_x, py) => tone(0.3 + (y - py) / tall * 0.16))
  layer.poly([sl!, top, sm!], tone(0.95))
  layer.poly([top, sr!, sm!], tone(0.56))
  layer.line([[x + wide * 0.1, y - 1], sm!, top], tone(lift ? 1 : 0.86), 1)
}

const clusters: Record<string, { size: readonly [number, number]; hue: 'teal' | 'plum'; shards: readonly (readonly [number, number, number, number, number])[] }> = {
  'crystal-a': { size: [56, 74], hue: 'teal', shards: [[16, 68, 34, 11, -8], [40, 68, 42, 12, 8], [28, 70, 62, 16, -1], [22, 72, 20, 9, -6], [36, 72, 24, 9, 5]] },
  'crystal-b': { size: [44, 48], hue: 'plum', shards: [[13, 43, 24, 9, -6], [30, 43, 28, 10, 6], [21, 45, 40, 12, 1]] },
  'crystal-c': { size: [30, 32], hue: 'teal', shards: [[10, 28, 18, 7, -3], [19, 29, 25, 9, 3]] },
}
const crystals = Object.entries(clusters).flatMap(([name, { size: [w, h], hue, shards }]) => [0, 1].map((lift) => sprite(lift ? `${name}-lit` : name, w, h, [w / 2, h - 3], (layer, mood) => {
  for (const [x, y, tall, wide, lean] of shards) shard(layer, mood[hue], mood.ink, [x, y], tall, wide, lean, lift)
  layer.outline(mix(mood.ink, mood[hue][0]!, 0.4))
})))

const dim = (layer: Layer, mood: Mood, amount: number) => layer.each((color) => mix(color, mood.ink, amount))
// Shards of sea glass on a ledge, sorted by nobody
const ledge = sprite('glass-shelf', 132, 74, [66, 68], (layer, mood) => {
  rock(layer, [[4, 70], [6, 46], [20, 38], [64, 34], [110, 37], [126, 46], [128, 70], [70, 73]], mood.stone, { seed: 71, grain: 10, tall: 0.8, cap: 0.2, rough: 0.24 })
  dim(layer, mood, 0.34)
}, { glass: [[-46, -30], [-30, -33], [-13, -34], [4, -34], [21, -33], [38, -31]] })
const glasses = (['teal', 'coral', 'weed', 'gold', 'plum'] as const).flatMap((hue, i) => [0, 1].map((lift) => sprite(`glass-${i}${lift ? '-lit' : ''}`, 16, 26, [8, 24], (layer, mood) => {
  const tall = [20, 15, 18, 12, 22][i]!
  layer.poly([[4, 24], [3, 24 - tall * 0.7], [7, 24 - tall], [11, 24 - tall * 0.8], [12, 24]], (x, y) => pick(mood[hue], (lift ? 0.74 : 0.46) + (x < 7 ? 0.2 : 0) + ((24 - y) / tall) * 0.14))
  layer.line([[5, 22], [5, 24 - tall * 0.7]], mood[hue].at(-1)!, 1)
  layer.outline(mix(mood.ink, mood[hue][0]!, 0.3))
})))

export const CAVE = [...crystals, ledge, ...glasses]
