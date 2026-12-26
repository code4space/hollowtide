import type { Tier } from '@hollowtide/contracts'
import { clamp, pack, paintPixels, rgbOf, type RGB } from '../../../stage/canvas'
import { TURN } from '../../../stage/strokes'

const DOTS = 17
const [OUTER, INNER] = [8.6, 4.3]
// Half the way from one tip to the next
const HALF = TURN / 10
const OUTLINE = rgbOf('#120d26')
// Driftwood, sea glass, jade, lapis, amethyst, gold, coral, mother of pearl. From the shadow to the light
const STONES: Record<Tier, readonly string[]> = {
  1: ['#4a4238', '#776a56', '#9c8c70', '#c3b28e', '#efe4c4'], 2: ['#34505c', '#55808c', '#82aeb4', '#b4d6d6', '#eefaf6'],
  3: ['#1d4a2a', '#2f7a3e', '#58ab58', '#93d67f', '#e4fac8'], 4: ['#1d2f6e', '#3357ac', '#5a8be4', '#96c0fa', '#e8f4ff'],
  5: ['#3b1a66', '#6a36a6', '#9c62da', '#cf9df6', '#f8e8ff'], 6: ['#6e3a08', '#b06c14', '#eca632', '#ffd870', '#fffbe0'],
  7: ['#6c1420', '#b02c30', '#ee6450', '#ffa68c', '#fff0e4'], 8: ['#123048', '#1d6a74', '#4fc4b0', '#a8f0d8', '#fbfff0'],
}
// Pearl is never one colour
const PEARL = ['#4fc4b0', '#b49cf0', '#f2a6c8', '#8fd0f0', '#f4e6a0'].map(rgbOf)
const WHITE: RGB = [255, 255, 255]

type Stone = Tier | 'light'
const cut = new Map<Stone, string>()

// Ten sides, each leans away from the ridge that runs to its tip
function colourAt(x: number, y: number, stone: Stone): RGB | null {
  const far = Math.hypot(x, y)
  const angle = Math.atan2(y, x) + TURN / 4 + TURN
  const side = Math.floor(angle / HALF)
  const along = (angle % HALF) / HALF
  const toNotch = side % 2 ? 1 - along : along
  const edge = (OUTER * INNER * Math.sin(HALF)) / (INNER * Math.sin(HALF * (1 - toNotch)) + OUTER * Math.sin(HALF * toNotch))
  if (far > edge) return null
  if (stone === 'light') return WHITE
  if (edge - far < 1) return OUTLINE
  const lean = Math.ceil(side / 2) * HALF * 2 - TURN / 4 + (side % 2 ? -1 : 1) * (TURN / 4)
  // The light comes from the upper left
  const light = -(Math.cos(lean) + Math.sin(lean)) / Math.SQRT2
  const tones = STONES[stone]
  const tone = clamp(Math.round(2 + light * 1.9), 0, tones.length - 1)
  const colour = rgbOf(tones[tone]!)
  if (stone !== 8 || tone === tones.length - 1) return colour
  return PEARL[side % PEARL.length]!.map((c, i) => Math.round((c + colour[i]!) / 2)) as unknown as RGB
}

// The picture of one star. Nothing where there is no canvas
export function starOf(stone: Stone): string {
  const known = cut.get(stone)
  if (known !== undefined) return known
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = DOTS
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const middle = (DOTS - 1) / 2
  paintPixels({ canvas, ctx }, (x, y) => {
    const colour = colourAt(x - middle, y - middle - 0.4, stone)
    return colour ? pack(colour) : 0
  })
  const url = canvas.toDataURL()
  cut.set(stone, url)
  return url
}
