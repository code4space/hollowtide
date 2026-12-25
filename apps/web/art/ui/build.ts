// Usage: node art/ui/build.ts [names]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { FRAMES, TILES } from './index.ts'

const OUT = path.join(import.meta.dirname, '../../public/ui')
const wanted = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })

const pictures = { ...Object.fromEntries(Object.entries(FRAMES).map(([name, { draw }]) => [name, draw])), ...TILES }
for (const [name, draw] of Object.entries(pictures)) {
  if (wanted.length && !wanted.includes(name)) continue
  const image = draw()
  const png = encodePng(image)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(1)} KB`)
}
