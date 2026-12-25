import { hex, type RGB } from '../kit/color.ts'
import { mix, spread, tones, type Ramp } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { BRASS, INK, IRON, ROPE } from './palette.ts'

const GLASS = {
  care: spread(5, '#1f6a5c', '#4fbf94', '#9ff0c0', '#f0fff0'),
  might: spread(5, '#a8481f', '#f0902f', '#ffc95c', '#fff6cf'),
  bargain: spread(5, '#5a2f8c', '#a062d8', '#d6a4ff', '#fbecff'),
} as const
type Tint = keyof typeof GLASS

// One sign for each boon, 13 by 13
const SIGNS: Record<string, { tint: Tint; rows: readonly string[] }> = {
  blanket: { tint: 'care', rows: ['', '', '.###########', '.#..#..#..##', '.###########', '', '.###########', '.##..#..#..#', '.###########', '', '.###########', '.#..#..#..##', '.###########'] },
  salts: { tint: 'care', rows: ['....#####', '....#...#', '.....###', '.....#.#', '....##.##', '...#.....#', '..#.......#', '..#########', '..####.####', '..###...###', '..####.####', '..#########', '...#######'] },
  pockets: { tint: 'care', rows: ['', '.....###', '....#...#', '...#######', '..#.......#', '.###########', '.#....#....#', '.#...###...#', '.#....#....#', '.#.........#', '.#.........#', '.###########', '..#.......#'] },
  stove: { tint: 'care', rows: ['....#...#', '...#...#', '....#...#', '', '.###########', '..#########', '#############', '..#########', '..#########', '...#######', '', '...#.#.#.#', '....#.#.#'] },
  lungs: { tint: 'care', rows: ['......#', '......#', '...##.#.##', '..###.#.###', '.####.#.####', '.#####.#####', '.####...####', '.####...####', '.####...####', '.####...####', '.###.....###', '..#.......#'] },
  whetstone: { tint: 'might', rows: ['..........###', '.........####', '........####', '.......####', '......####', '.....####', '.#..####', '.#####.', '..###', '.#####', '###..#', '##...', ''] },
  barnacle: { tint: 'might', rows: ['', '.....###', '....#####', '...##.#.##', '..##.###.##', '..#..###..#', '.##.#####.##', '.#..#####..#', '.#.#######.#', '##.#######.##', '#..#######..#', '#############', '.###########'] },
  breeze: { tint: 'might', rows: ['', '......###', '.....#...#', '.........#', '.########', '', '.##########', '...........#', '........#..#', '.######..##', '.......#', '....#..#', '.....##'] },
  keel: { tint: 'might', rows: ['.....###', '.....#.#', '.....###', '...#######', '......#', '......#', '#.....#.....#', '##....#....##', '###...#...###', '.##...#...##', '..##..#..##', '...#######', '.....###'] },
  practice: { tint: 'might', rows: ['......#', '.....###', '....#####', '...###.###', '..##.....##', '......#', '.....###', '....#####', '...###.###', '..##.....##', '', '..#########', '..#########'] },
  reckless: { tint: 'bargain', rows: ['.......###', '......###', '.....###', '....###', '...#######', '..#######', '.....###', '....###', '...###', '..###', '..##', '.##', '.#'] },
  ballast: { tint: 'bargain', rows: ['.....###', '....#...#', '....#...#', '.....###', '...#######', '..#########', '..#########', '.###########', '.###########', '.###########', '#############', '#############'] },
  coat: { tint: 'bargain', rows: ['', '', '....#####', '..#########', '.####.#.####', '.###.###.###', '.####.#.####', '#############', '#############', '', '..##.....##', '...#######'] },
  chair: { tint: 'bargain', rows: ['..##', '..##', '..##', '..##', '..##', '..##', '..########', '..########', '..##....##', '..##....##', '..##....##', '..##....##', '..##....##'] },
  hairline: { tint: 'bargain', rows: ['......#', '......##', '.......#', '......##', '.....##', '..#..#', '..#####', '.....##.##', '......###.#', '.....##', '....##', '....#', '...##'] },
  lowwater: { tint: 'bargain', rows: ['......#', '......#', '......#', '...#..#..#', '....#.#.#', '.....###', '......#', '', '.##..##..##', '#..##..##..#', '', '.##..##..##', '#..##..##..#'] },
}
export const LANTERNS = Object.keys(SIGNS)

export const LANTERN = { width: 27, height: 36 }
function body(layer: Layer, x: number, y: number, wide: number, tall: number, glass: Ramp) {
  const middle = (wide - 1) / 2
  layer.fill(x, y, x + wide - 1, y + tall - 1, (px, py) => {
    const [u, v] = [(px - x - middle) / middle, (py - y) / (tall - 1)]
    if (Math.abs(u) > 1 - Math.abs(v - 0.5) * 0.24) return undefined
    const bright = 1 - Math.hypot(u * 0.9, (v - 0.54) * 1.5) * 0.8
    return glass[Math.max(1, Math.min(4, Math.round(bright * 4.6)))]!
  })
}
const rib = (layer: Layer, x: number, y: number, wide: number, tall: number) =>
  layer.rect(x, y, wide, tall, (px, py) => BRASS[py === y ? 5 : px < x + wide * 0.3 ? 4 : px > x + wide * 0.7 ? 1 : 3]!)

export function boonLantern(name: string) {
  const layer = new Layer(LANTERN.width, LANTERN.height)
  const { tint, rows } = SIGNS[name] ?? { tint: 'might', rows: [] }
  const glass = GLASS[tint]
  layer.rect(13, 0, 1, 4, ROPE[1]!)
  layer.ellipse(13, 5, 2.4, 2.4, BRASS[4]!)
  layer.dot(13, 5, INK)
  rib(layer, 10, 7, 7, 2)
  rib(layer, 6, 9, 15, 3)
  body(layer, 3, 12, 21, 18, glass)
  rib(layer, 5, 30, 17, 2)
  rib(layer, 9, 32, 9, 2)
  layer.outline(INK)
  const ink: RGB = mix(glass[0]!, INK, 0.72)
  layer.sprite(rows, { '#': ink }, 7, 14)
  return layer
}

// From afar only the light differs
export const TINTS = Object.keys(GLASS) as Tint[]
export function smallLantern(tint: Tint) {
  const layer = new Layer(11, 17)
  layer.rect(5, 0, 1, 3, ROPE[1]!)
  rib(layer, 3, 3, 5, 2)
  body(layer, 1, 5, 9, 8, GLASS[tint])
  rib(layer, 2, 13, 7, 2)
  layer.outline(INK)
  return layer
}

const LIGHTS = {
  elite: { glass: tones('#c2502a', '#ff9f45', '#ffe08a', '#fffbe0'), halo: hex('#ffab52'), reach: 21 },
  boss: { glass: tones('#1f7a78', '#3fd0c0', '#a8fff0', '#f4fffb'), halo: hex('#5fe8dc'), reach: 30 },
} as const
export const BEACONS = Object.keys(LIGHTS) as (keyof typeof LIGHTS)[]
export const BEACON = { width: 62, height: 62 }
// Outer wall is the left edge
export function beacon(kind: keyof typeof LIGHTS) {
  const { glass, halo, reach } = LIGHTS[kind]
  const layer = new Layer(BEACON.width, BEACON.height)
  const [x, y] = [15, 31]
  for (let py = 0; py < BEACON.height; py++) for (let px = 0; px < BEACON.width; px++) {
    const near = 1 - Math.hypot(px - x, py - y) / reach
    if (near > 0) layer.set(px, py, halo, 24 + Math.floor(near * 5) * 26)
  }
  layer.rect(0, y - 13, 17, 2, (_x, py) => IRON[py === y - 13 ? 4 : 2]!)
  layer.line([[0, y - 4], [8, y - 11]], IRON[2]!, 1.6)
  layer.rect(x, y - 11, 1, 5, IRON[3]!)
  layer.poly([[x - 5, y - 5], [x, y - 9], [x + 5, y - 5]], IRON[2]!)
  layer.rect(x - 4, y - 5, 9, 10, (px, py) => {
    const far = Math.abs(px - x) + Math.abs(py - y) * 0.5
    return glass[far < 1.5 ? 3 : far < 3 ? 2 : far < 4.4 ? 1 : 0]!
  })
  for (const px of [x - 4, x + 4]) layer.rect(px, y - 5, 1, 10, IRON[1]!)
  layer.rect(x - 5, y + 5, 11, 2, IRON[3]!)
  if (kind === 'boss') for (const px of [x - 2, x + 2]) layer.rect(px, y - 1, 1, 2, INK)
  return layer
}
