// Usage: node art/diorama/build.ts [places]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { HEIGHT, PLANES, WIDTH, type Painting } from './kit.ts'

const OUT = path.join(import.meta.dirname, '../../public/diorama')
const COLORS = 220
const PLACES = ['tide', 'ember', 'bloom', 'gale', 'stone', 'spark', 'frost', 'venom', 'gloom', 'lumen', 'warden', 'sleeper']

const wanted = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
for (const name of PLACES.filter((place) => !wanted.length || wanted.includes(place))) {
  const { painting } = (await import(`./places/${name}.ts`)) as { painting: Painting }
  // All depths in one sheet, one above the other
  const sheet = new Layer(WIDTH, HEIGHT * PLANES.length)
  PLANES.forEach((plane, row) => {
    const layer = new Layer(WIDTH, HEIGHT)
    painting[plane]?.(layer)
    sheet.stamp(layer, 0, row * HEIGHT)
  })
  limitPalette(sheet, COLORS)
  const png = encodePng(sheet)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name}: ${(png.length / 1024).toFixed(1)} KB`)
}
