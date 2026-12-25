// Usage: node art/journal/build.ts [names]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng, type Canvas } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import { button, cover, frame, index, knot, loop, note, page, pouch, rose, rubber, spine } from './logbook.ts'
import { faces } from './faces.ts'
import * as room from './room.ts'
import { PLATES, sketch } from './sketch.ts'
import { stamps } from './stamps.ts'

const OUT = path.join(import.meta.dirname, '../../public/journal')
const wanted = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })

const PICTURES: Record<string, () => Canvas> = {
  ...room,
  ...faces(),
  stamps, cover, spine, frame, knot, loop, rose, rubber, pouch,
  ...Object.fromEntries((['left', 'right', 'single'] as const).map((side) => [`page-${side}`, () => page(side)])),
  ...Object.fromEntries((['story', 'side', 'errands', 'achievement'] as const).flatMap((name) => [
    [`index-${name}`, () => index(name, false)], [`index-${name}-open`, () => index(name, true)],
  ])),
  ...Object.fromEntries((['note', 'sky', 'rose', 'leaf'] as const).map((name) => [`note-${name}`, () => note(name)])),
  ...Object.fromEntries((['red', 'blue', 'brass', 'green'] as const).map((name) => [`button-${name}`, () => button(name)])),
  ...Object.fromEntries(Object.entries(PLATES).map(([id, plate]) => [id, () => sketch(plate)])),
}

for (const [name, draw] of Object.entries(PICTURES)) {
  if (wanted.length && !wanted.some((word) => name.startsWith(word))) continue
  const image = draw()
  limitPalette(image, 96)
  const png = encodePng(image)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(1)} KB`)
}
