// Usage: node art/deep/build.ts [names]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import type { Layer } from '../scenes/kit/layer.ts'
import { CLOTHS, empty, flag } from './flags.ts'
import { bank, bell, bottom, cave, dream, float, jetty, mound, planks, rays, sky, surface, wall } from './place.ts'

const ROOT = path.join(import.meta.dirname, '../../public/deep')

const PICTURES: Record<string, () => Layer> = {
  ...Object.fromEntries(Object.keys(CLOTHS).flatMap((id) => [[`flag/${id}`, () => flag(id, false)], [`flag/${id}-gilded`, () => flag(id, true)]])),
  'flag/none': empty,
  sky, 'wall-left': () => wall(21), 'wall-right': () => wall(58), 'bank-left': () => bank(21), 'bank-right': () => bank(58),
  jetty, planks, surface, rays, bell, 'cave-hollow': () => cave('hollow'), 'cave-rim': () => cave('rim'), mound, bottom, dream,
  ...Object.fromEntries((['locked', 'open', 'beaten'] as const).map((state) => [`float-${state}`, () => float(state)])),
}

const wanted = process.argv.slice(2)
for (const [name, draw] of Object.entries(PICTURES)) {
  if (wanted.length && !wanted.some((word) => name.startsWith(word))) continue
  const picture = draw()
  limitPalette(picture, 120)
  const [file, png] = [path.join(ROOT, `${name}.png`), encodePng(picture)]
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, png)
  console.log(`${name}: ${picture.width} by ${picture.height}, ${(png.length / 1024).toFixed(1)} KB`)
}
