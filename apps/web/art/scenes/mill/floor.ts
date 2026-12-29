import { EDGE, FLOOR_DEEP, leftBank, rightBank, TALL_LAND, WIDE_LAND, type Land } from '../../../src/features/mill/scene/land.ts'
import type { RGB } from '../../kit/color.ts'
import { facets, noise, random, spot } from '../kit/chance.ts'
import { bayer, mix, pick, type Ramp } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { pebbles, tuft } from '../kit/nature.ts'
import { grain, pile, sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

const mudOf = ({ sand, plum }: Mood): Ramp => sand.map((color, i) => mix(color, plum[Math.min(4, i)]!, 0.62))
const chips = facets(3, 2, 47)
// Lower than the quay, more so in front
const dropOf = (land: Land, y: number) => 9 + ((y - land.back) / (land.planks - land.back)) * 15

interface Slab { left: number; right: number; luck: number }
function rowsOf(land: Land) {
  const rows: { top: number; bottom: number; slabs: Slab[] }[] = []
  let top = land.back + 5
  for (let row = 0; top < EDGE; row++) {
    const bottom = Math.min(EDGE, top + Math.round(7 + row * 1.5))
    const next = random(`mill paving ${land.name}${row}`)
    const slabs: Slab[] = []
    for (let left = land.left - next() * 30; left < land.left + land.width;) {
      const right = left + 26 + next() * 30 + row
      slabs.push({ left, right, luck: next() })
      left = right
    }
    rows.push({ top, bottom, slabs })
    top = bottom
  }
  return rows
}

function pavingOf(land: Land) {
  const rows = rowsOf(land)
  return (mood: Mood, x: number, y: number): RGB => {
    if (y <= land.back) return mood.flag.at(-1)!
    if (y < land.back + 4) return pick(mood.flag, 0.82 + (spot(Math.floor(x / 34), 2, 61) - 0.5) * 0.2 - (Math.round(x) % 34 === 0 ? 0.4 : 0))
    if (y === land.back + 4) return mood.joint[0]!
    const row = rows.find(({ bottom }) => y < bottom) ?? rows.at(-1)!
    const slab = row.slabs.find(({ right }) => x < right) ?? row.slabs.at(-1)!
    const [near, side] = [y === row.bottom - 1, x > slab.right - 1.2]
    if (near || side) return mood.joint[near ? 0 : 1]!
    const cell = chips(x, y)
    const lit = y === row.top || x < slab.left + 1
    const worn = noise(x / 11, y / 6, 24) - 0.5
    const tone = 0.62 + (slab.luck - 0.5) * 0.2 + worn * 0.22 + (cell.luck > 0.93 ? -0.1 : cell.luck < 0.05 ? 0.08 : 0) + (lit ? 0.12 : 0)
    const heap = noise(x / 46, y / 13, 53) * 0.7 + noise(x / 9, y / 4, 54) * 0.3 + Math.max(0, 1 - (y - land.back) / 18) * 0.1
    const stone = pick(mood.flag, tone)
    return heap > 0.76 ? mix(stone, pick(mood.sand, 0.4 + heap * 0.4), heap > 0.81 ? 0.7 : 0.4) : stone
  }
}

// What the tide forgot when it stopped
function mudAt(land: Land, mood: Mood, x: number, y: number): RGB {
  const near = (y - land.back) / (EDGE - land.back)
  const deep = 60 / (y - land.back + 46)
  const [u, v] = [(x - 440) * deep, deep * 90]
  const patch = noise(u / 34 + 20, v / 9, 31) * 0.62 + noise(u / 12 + 20, v / 4, 32) * 0.38 - 0.5
  const ripple = Math.sin(v * 1.9 + noise(u / 30, v / 8, 33) * 9) > 0.84 && noise(u / 40 + 9, v / 11, 34) > 0.5
  const tone = 0.5 + patch * 0.7 - near * 0.12 - (ripple ? 0.14 : 0)
  const color = pick(mudOf(mood), tone)
  const wet = noise(u / 26 + 40, v / 5, 35)
  // Puddles keep a piece of the sky
  if (wet > 0.71) return wet < 0.725 ? mix(color, mood.shade, 0.45) : mix(mood.sea[wet > 0.79 ? 1 : 2]!, mood.sky[9]!, bayer(x, y) < 0.4 ? 0.5 : 0.24)
  return color
}

function plankAt(land: Land, mood: Mood, x: number, y: number): RGB {
  const tall = 10
  const row = Math.floor((y - land.planks) / tall)
  const part = (y - land.planks) % tall
  const joint = Math.floor(spot(row, 4, 6) * 84)
  const board = Math.floor((x + joint) / 84)
  if (part === tall - 1) return mood.deck[0]!
  if (Math.round(x + joint) % 84 === 0) return mood.deck[1]!
  if (part === 4 && [3, 81].includes(Math.round(x + joint) % 84)) return mood.iron[1]!
  const patched = spot(board, row, 18) > 0.84
  return grain(patched ? mood.pale : mood.deck, 0.6 + (spot(board, row, 8) - 0.5) * 0.24 + (part === 0 ? 0.16 : 0), x + board * 57, part, row + 3)
}

function wallAt(mood: Mood, x: number, y: number, top: number, turned: number): RGB {
  const row = Math.floor((y - top) / 9)
  const seam = Math.floor(y - top) % 9 === 0 || Math.round(x + (row % 2) * 13) % 26 === 0
  const tone = turned + (spot(Math.floor((x + (row % 2) * 13) / 26), row, 75) - 0.5) * 0.2 - (seam ? 0.18 : 0) - (y < top + 2 ? 0.16 : 0)
  const damp = noise(x / 11, y / 9, 73) > 0.56
  return damp ? mix(pick(mood.stone, tone), mood.weed[noise(x / 4, y / 3, 76) > 0.55 ? 2 : 1]!, 0.6) : pick(mood.stone, tone)
}

function groundAt(land: Land, paving: ReturnType<typeof pavingOf>, mood: Mood, x: number, y: number): RGB | undefined {
  const [left, right] = [leftBank(land, y), rightBank(land, y)]
  const inRace = x > left && x < right
  if (y >= land.planks && x > land.race.front[0] - 9 && x < land.race.front[1] + 9) return plankAt(land, mood, x, y)
  if (!inRace) return y < land.back ? undefined : x > left - 1.6 && x < right + 1.6 ? mood.flag.at(-1)! : paving(mood, x, y)
  // The banks fall away on both sides
  const slant = 0.42
  const drop = dropOf(land, y)
  const inside = Math.min(x - left, right - x)
  if (inside < drop * slant) return wallAt(mood, x, y, y - inside / slant, x < 500 ? 0.34 : 0.62)
  const foot = inside < drop * slant + 5
  const mud = mudAt(land, mood, x, y)
  return y < land.back - 12 ? undefined : foot ? mix(mud, mood.shade, 0.34) : mud
}

// Under the planks it goes on, for wide windows
function faceAt(land: Land, mood: Mood, x: number, y: number): RGB {
  const timber = x > land.race.front[0] - 9 && x < land.race.front[1] + 9
  if (y < EDGE + 7) return timber ? grain(mood.deck, y === EDGE ? 0.95 : 0.4, x, y, 71) : pick(mood.flag, y === EDGE ? 0.95 : 0.5 + (spot(Math.floor(x / 47), 1, 72) - 0.5) * 0.18 - (y > EDGE + 5 ? 0.24 : 0))
  if (timber) return pick(mood.iron, 0.12 + noise(x / 30, y / 9, 74) * 0.16)
  return wallAt(mood, x, y, EDGE + 8, 0.44 - ((y - EDGE) / FLOOR_DEEP) * 0.3)
}

const top = 12
const floorOf = (land: Land) => {
  const paving = pavingOf(land)
  return sprite(`floor-${land.name}`, land.width, EDGE - land.back + FLOOR_DEEP + top, [0, 0], (layer, mood) => {
    layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
      const [x, y] = [px + land.left, py + land.back - top]
      return y < EDGE ? groundAt(land, paving, mood, x, y) : faceAt(land, mood, x, y)
    })
    dress(layer, land, mood)
  })
}

function dress(layer: Layer, land: Land, mood: Mood) {
  const at = (x: number, y: number) => [x - land.left, y - land.back + top] as const
  const [from, to] = land.race.front
  // Shade under the lip of the planks
  layer.fill(...at(from + 4, land.planks - 5), ...at(to - 4, land.planks - 1), (x, y) => (layer.has(x, y) ? mix(layer.color(x, y), mood.shade, 0.4) : undefined))
  for (let x = from - 4; x < to + 8; x += 62) pile(layer, x - land.left, EDGE + 6 - land.back + top, layer.height, 13, mood.wood, x)
  const race = (px: number, py: number) => {
    const [x, y] = [px + land.left, py + land.back - top]
    return y > land.back && y < land.planks - 8 && x > leftBank(land, y) + 14 && x < rightBank(land, y) - 14
  }
  pebbles(layer, 90, top, mood.pebble, `race ${land.name}`, race, 0.5)
  for (const [share, y, size] of [[0.1, 0.34, 7], [0.92, 0.5, 8], [0.2, 0.86, 9], [0.83, 0.2, 5]] as const) {
    const py = land.back + (land.planks - land.back) * y
    tuft(layer, ...at(leftBank(land, py) + (rightBank(land, py) - leftBank(land, py)) * share, py), size, mood.weed, `race${share}`)
  }
}

export const FLOOR = [floorOf(WIDE_LAND), floorOf(TALL_LAND)]
