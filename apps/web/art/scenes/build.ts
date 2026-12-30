// Usage: node art/scenes/build.ts [names], for example: harbor battle/kiln
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { arena } from './battle/arena.ts'
import { drybell } from './battle/drybell.ts'
import { kiln } from './battle/kiln.ts'
import { lanternmire } from './battle/lanternmire.ts'
import { stillwater } from './battle/stillwater.ts'
import { tower } from './battle/tower.ts'
import { undertow } from './battle/undertow.ts'
import { vane } from './battle/vane.ts'
import { encounter } from './encounter.ts'
import { harbor, harborTide } from './harbour.ts'
import { limitPalette } from './kit/color.ts'
import type { Layer } from './kit/layer.ts'

const OUT = path.join(import.meta.dirname, '../../public/scenes')
const COLORS = 128

const SCENES: Record<string, () => Layer> = {
  harbor, 'harbor-tide': harborTide, encounter,
  'battle/arena': arena, 'battle/drybell': drybell, 'battle/lanternmire': lanternmire, 'battle/kiln': kiln,
  'battle/vane': vane, 'battle/stillwater': stillwater, 'battle/tower': tower, 'battle/undertow': undertow,
}

function save(name: string, image: Layer) {
  const png = encodePng(image)
  const target = path.join(OUT, `${name}.png`)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, png)
  return `${name}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(1)} KB`
}

const words = process.argv.slice(2)
const wanted = (name: string) => !words.length || words.some((word) => name.startsWith(word))

for (const [name, draw] of Object.entries(SCENES)) {
  if (!wanted(name)) continue
  const image = draw()
  limitPalette(image, COLORS)
  console.log(save(name, image))
}
