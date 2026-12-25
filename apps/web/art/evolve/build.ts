// Usage: node art/evolve/build.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { FRAMES, TILE, tileFrame } from './frames.ts'
import { loft, shelf, wall } from './loft.ts'
import { ELEMENTS, NOOK, nook } from './nooks.ts'
import { gems, pennant, scales } from './rarity.ts'
import { book, knots, marks, page, stars, strangers } from './small.ts'

const OUT = path.join(import.meta.dirname, '../../public/evolve')

function row(parts: readonly Layer[]) {
  const sheet = new Layer(parts.reduce((sum, { width }) => sum + width, 0), Math.max(...parts.map(({ height }) => height)))
  let left = 0
  for (const part of parts) {
    sheet.stamp(part, left, 0)
    left += part.width
  }
  return sheet
}

function frames() {
  const sheet = new Layer(TILE.width * FRAMES.length, TILE.height * 2)
  sheet.stamp(row(FRAMES.map((tier) => tileFrame(tier))), 0, 0)
  sheet.stamp(row(FRAMES.map((tier) => tileFrame(tier, true))), 0, TILE.height)
  return sheet
}

const ART: Record<string, () => Layer> = {
  frames, loft, shelf, wall, stars, marks, knots, strangers, page, book, gems, pennant, scales,
  nooks: () => row(ELEMENTS.map((name) => nook(name))),
}

mkdirSync(OUT, { recursive: true })
for (const [name, draw] of Object.entries(ART)) {
  const layer = draw()
  limitPalette(layer, 230)
  const png = encodePng(layer)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name} ${layer.width}x${layer.height}: ${(png.length / 1024).toFixed(1)} KB`)
}
console.log(`tile ${TILE.width}x${TILE.height}, nook ${NOOK}`)
