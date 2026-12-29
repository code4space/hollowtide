import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { fbm, random, spot } from '../kit/chance.ts'
import { bayer, mix, pick, tones, type Ramp } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { piece, type Piece } from '../title/sheet.ts'
import { CLOUD, SKY } from './palette.ts'

const { hypot, floor, round, max, min, sin, cos, atan2, log, PI, abs } = Math

// A tower is a heap of small billows. Its light belongs to the whole tower, every billow only bends it
interface Tower { x: number; base: number; wide: number; high: number }
interface Billow { x: number; y: number; r: number; tone: number }
// Tone runs from the deep shade to the lit crown, edge is 1 at the rim of a billow
type Shade = (tone: number, edge: number, px: number, py: number) => RGB

const moonlit = (haze: number): Shade => (tone, _, px, py) => mix(pick(CLOUD, clamp(tone + (bayer(px, py) - 0.5) * 0.06)), SKY[8]!, haze)
// A storm shines from inside, between the billows
const STORM: Ramp = tones('#1a1238', '#33246c', '#6450b4', '#a896f0', '#e2dcff', '#ffffff')
const stormy: Shade = (tone, edge, px, py) => pick(STORM, clamp(0.16 + (1 - tone) * 0.6 + edge ** 4 * 0.2 + (bayer(px, py) - 0.5) * 0.12))

// Thrown at random into half an oval, the high ones lie further back
function heap({ x, base, wide, high }: Tower, chance: () => number): Billow[] {
  const count = round(16 + (wide * high) / 34)
  return Array.from({ length: count }, (): Billow => {
    const [angle, far] = [PI * (1 + chance()), chance() ** 0.42]
    const [dx, dy] = [cos(angle) * wide * 0.5 * far, sin(angle) * high * far]
    const r = max(1.8, high * (0.11 + chance() ** 2.2 * 0.26) * (1.12 - abs(dx) / wide))
    return { x: x + dx, y: base + dy + r * 0.4, r, tone: 0.36 + (-dy / high) * 0.5 - (dx / wide) * 0.26 }
  }).sort((a, b) => a.y + a.r * 0.4 - b.y - b.r * 0.4)
}
function drawBillows(layer: Layer, billows: readonly Billow[], shade: Shade, wraps: boolean, low = layer.height) {
  const { width } = layer
  for (const { x, y, r, tone } of billows) for (const shift of wraps ? [-width, 0, width] : [0]) {
    const cx = x + shift
    if (cx + r < 0 || cx - r > width) continue
    layer.fill(cx - r, y - r, cx + r, y + r, (px, py) => {
      const [nx, ny] = [(px - cx) / r, (py - y) / r]
      const edge = hypot(nx, ny)
      return edge > 1 || py > low ? undefined : shade(tone + (-ny * 0.66 - nx * 0.4) * 0.24, edge, px, py)
    })
  }
}
// Everything below the towers, so nothing shines through
function drawBody(layer: Layer, { x, base, wide, high }: Tower, shade: Shade, wraps: boolean) {
  for (const shift of wraps ? [-layer.width, 0, layer.width] : [0]) {
    layer.ellipse(x + shift, base, wide * 0.46, high * 0.82, (px, py) => (py > base + 2 ? undefined : shade(0.4 + ((base - py) / high) * 0.4, 0.4, px, py)))
  }
}

interface Sea { width: number; height: number; rise: number; least: number; most: number; haze: number }
const SEAS = {
  far: { width: 384, height: 48, rise: 14, least: 7, most: 15, haze: 0.42 },
  mid: { width: 448, height: 96, rise: 28, least: 14, most: 30, haze: 0.16 },
  near: { width: 512, height: 160, rise: 46, least: 26, most: 50, haze: 0 },
} as const satisfies Record<string, Sea>
const ROWS = 4

function drawSea(layer: Layer, name: keyof typeof SEAS, shade: Shade) {
  const { width, height, rise, least, most } = SEAS[name]
  const chance = random(`sea ${name}`)
  const count = round(width / (most * 1.35))
  for (let row = 0; row < ROWS; row++) {
    const base = rise + 4 + (row / (ROWS - 1)) * (height - rise) * 0.86
    const towers = Array.from({ length: count }, (_, i): Tower => {
      const high = least + chance() ** 1.5 * (most - least) * (row ? 0.8 : 1)
      return { x: ((i + (row % 2) * 0.5 + chance() * 0.6) / count) * width, base: base + chance() * 4, wide: high * (2 + chance() * 1.3), high }
    }).sort((a, b) => b.high - a.high)
    // The further down, the less light
    const dim: Shade = (tone, edge, px, py) => shade(tone - row * 0.07 - max(0, py - base) * 0.012, edge, px, py)
    layer.fill(0, base, width - 1, height - 1, (px, py) => dim(0.42 + (fbm(px / 22, py / 9, 5 + row) - 0.5) * 0.4, 0.3, px, py))
    for (const tower of towers) drawBody(layer, tower, dim, true)
    for (const tower of towers) drawBillows(layer, heap(tower, chance), dim, true)
  }
}

function seaPiece(name: keyof typeof SEAS, isLit = false): Piece {
  const { width, height, rise, haze } = SEAS[name]
  return piece(isLit ? `${name}-lit` : name, width, height, [0, rise], (layer) => drawSea(layer, name, isLit ? stormy : moonlit(haze)))
}
export const SEA = { far: seaPiece('far'), mid: seaPiece('mid'), near: seaPiece('near'), midLit: seaPiece('mid', true), nearLit: seaPiece('near', true) }

// Middle, width and height of the towers of one cloud, as shares of it
const HEAPS = [[0.5, 0.42, 0.66], [0.3, 0.36, 0.44], [0.7, 0.38, 0.4], [0.17, 0.24, 0.22], [0.84, 0.26, 0.2]] as const
// One cloud on its own, flat and torn below
function loner(name: string, wide: number, high: number, haze: number): Piece {
  const chance = random(`loner ${name}`)
  const base = round(high * 0.86)
  return piece(name, wide, high, [wide / 2, base], (layer) => {
    const shade = moonlit(haze)
    const towers = HEAPS.map(([x, across, up]): Tower => ({ x: wide * x, base, wide: wide * across, high: high * up }))
    for (const tower of towers) drawBody(layer, tower, shade, false)
    for (const tower of towers) drawBillows(layer, heap(tower, chance), shade, false, base)
    for (let y = base - 2; y <= base + 2; y++) for (let x = 0; x < wide; x++) if (y < high && (y > base || spot(floor(x / 6), y, 8) > 0.5)) layer.data[(y * wide + x) * 4 + 3] = 0
  })
}
export const LONERS = [loner('cloud-a', 130, 40, 0.24), loner('cloud-b', 92, 30, 0.3), loner('cloud-c', 58, 20, 0.36), loner('cloud-d', 190, 58, 0.06), loner('cradle', 66, 24, 0)]

// ---- What lies behind everything ----

const HEAVENS = { wide: 740, high: 330 }
// A river of stars, from the left horizon up to the right
function drawHeaven(layer: Layer) {
  const { width, height } = layer
  layer.fill(0, 0, width - 1, height - 1, (px, py) => {
    const along = px / width
    const middle = height * (0.98 - along * 0.98) - sin(along * PI) * 46
    const near = clamp(1 - abs(py - middle) / (58 + fbm(px / 60, py / 60, 4) * 60))
    const luck = spot(px, py, 91)
    if (luck > 0.9955 - near * 0.034) return luck > 0.9988 ? SKY[13]! : luck > 0.985 ? SKY[10]! : SKY[8]!
    const dust = fbm(px / 34, py / 22, 12)
    const lane = clamp(1 - abs(py - middle - 6 + (fbm(px / 40, 3, 8) - 0.5) * 40) / 13) * clamp((dust - 0.36) * 3)
    const step = floor(clamp((near * (0.42 + dust * 0.9) - lane * 0.55) * clamp((height - py) / 90)) * 6 + bayer(px, py) * 0.95)
    return step >= 2 ? SKY[min(9, 2 + step)]! : undefined
  })
}
export const HEAVEN = piece('heaven', HEAVENS.wide, HEAVENS.high, [HEAVENS.wide / 2, HEAVENS.high], drawHeaven)

// The same spiral as in the floor, a long way off
const GALAXY = { wide: 300, high: 170, turn: -0.42, flat: 0.46, reach: 140 }
const GALAXY_INKS = tones('#18123a', '#2e2260', '#543e8c', '#8c6cb0', '#d6b0c4', '#ffecce')
function drawGalaxy(layer: Layer) {
  const { wide, high, turn, flat, reach: far } = GALAXY
  layer.fill(0, 0, wide - 1, high - 1, (px, py) => {
    const [x, y] = [px - wide / 2, py - high / 2]
    const [u, v] = [(x * cos(turn) + y * sin(turn)) / far, (-x * sin(turn) + y * cos(turn)) / (far * flat)]
    const reach = hypot(u, v)
    if (reach > 1) return undefined
    const phase = ((atan2(v, u) / (PI * 2) - log(max(reach, 0.04)) * 0.62) * 2 + 20) % 1
    const arm = max(0, 1 - abs(phase - 0.5) * 4.4 * (0.6 + reach)) * (1 - reach) ** 0.7
    const luck = spot(px, py, 17)
    if (luck > 0.972 - arm * 0.05 && reach < 0.96) return luck > 0.99 ? GALAXY_INKS[5]! : GALAXY_INKS[4]!
    const power = max(0, 1 - reach / 0.24) ** 1.3 * 1.2 + arm * (0.45 + fbm(px / 9, py / 7, 6) * 0.8) + (1 - reach) * 0.14
    const step = floor(clamp(power) * 6 + bayer(px, py) * 0.95)
    return step < 1 ? undefined : GALAXY_INKS[min(5, step - 1)]!
  })
}
export const GALAXY_PIECE = piece('galaxy', GALAXY.wide, GALAXY.high, [GALAXY.wide / 2, GALAXY.high / 2], drawGalaxy)
