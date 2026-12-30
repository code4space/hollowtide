import type { Tier } from '@hollowtide/contracts'
import { pack, paintPixels, rgbOf, type RGB } from '../../../stage/canvas'

const OUTLINE = rgbOf('#120d26')
const WHITE: RGB = [255, 255, 255]
// A stone seen from the side: table, crown and point. Digits are tones, from the shadow to the light
const CUT = [
  '...ooooooooooo...',
  '..o44333333321o..',
  '.o4433444433221o.',
  'o444334444332211o',
  'o333333333322221o',
  'ooooooooooooooooo',
  'o344322333221110o',
  '.o3432223322110o.',
  '..o34222332110o..',
  '...o342233110o...',
  '....o4223310o....',
  '.....o42310o.....',
  '......o420o......',
  '.......o2o.......',
  '........o........',
] as const
const [WIDTH, HEIGHT] = [CUT[0].length, CUT.length]
// Driftwood, sea glass, jade, lapis, amethyst, gold, coral, mother of pearl. From the shadow to the light
const STONES: Record<Tier, readonly string[]> = {
  1: ['#4a4238', '#776a56', '#9c8c70', '#c3b28e', '#efe4c4'], 2: ['#34505c', '#55808c', '#82aeb4', '#b4d6d6', '#eefaf6'],
  3: ['#1d4a2a', '#2f7a3e', '#58ab58', '#93d67f', '#e4fac8'], 4: ['#1d2f6e', '#3357ac', '#5a8be4', '#96c0fa', '#e8f4ff'],
  5: ['#3b1a66', '#6a36a6', '#9c62da', '#cf9df6', '#f8e8ff'], 6: ['#6e3a08', '#b06c14', '#eca632', '#ffd870', '#fffbe0'],
  7: ['#6c1420', '#b02c30', '#ee6450', '#ffa68c', '#fff0e4'], 8: ['#123048', '#1d6a74', '#4fc4b0', '#a8f0d8', '#fbfff0'],
}
// Pearl is never one colour
const PEARL = ['#4fc4b0', '#b49cf0', '#f2a6c8', '#8fd0f0', '#f4e6a0'].map(rgbOf)
const PEARL_BAND = 3

type Stone = Tier | 'light'
const cut = new Map<Stone, string>()

const between = (a: RGB, b: RGB) => a.map((value, i) => Math.round((value + b[i]!) / 2)) as unknown as RGB

function colourAt(x: number, y: number, stone: Stone): RGB | null {
  const mark = CUT[y]![x]!
  if (mark === '.') return null
  if (stone === 'light') return WHITE
  if (mark === 'o') return OUTLINE
  const colour = rgbOf(STONES[stone][Number(mark)]!)
  return stone === 8 && mark !== '4' ? between(PEARL[Math.floor((x + y) / PEARL_BAND) % PEARL.length]!, colour) : colour
}

// The picture of one gem. Nothing where there is no canvas
export function gemOf(stone: Stone): string {
  const known = cut.get(stone)
  if (known !== undefined) return known
  const canvas = document.createElement('canvas')
  Object.assign(canvas, { width: WIDTH, height: HEIGHT })
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  paintPixels({ canvas, ctx }, (x, y) => {
    const colour = colourAt(x, y, stone)
    return colour ? pack(colour) : 0
  })
  const url = canvas.toDataURL()
  cut.set(stone, url)
  return url
}
