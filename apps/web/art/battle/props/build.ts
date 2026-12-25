// Usage: node art/battle/props/build.ts [preview.png [ids]]
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { Canvas, encodePng } from '../../kit/png.ts'
import { limitPalette } from '../../scenes/kit/color.ts'
import { draw, type Drawn } from './kit.ts'
import { PROPS } from './index.ts'

const ROOT = path.join(import.meta.dirname, '../../..')
const WIDTH = 1024
const COLORS = 256

// Tallest first, row by row
function pack(all: Drawn[]) {
  const spots: Record<string, [number, number, number, number, number]> = {}
  let [x, y, row] = [0, 0, 0]
  for (const one of [...all].sort((a, b) => b.h - a.h || a.id.localeCompare(b.id))) {
    const wide = one.w * one.frames.length
    if (wide > WIDTH) throw new Error(`${one.id} is ${wide} wide, use fewer or smaller frames`)
    if (x + wide > WIDTH) [x, y, row] = [0, y + row, 0]
    spots[one.id] = [x, y, one.w, one.h, one.frames.length]
    x += wide
    row = Math.max(row, one.h)
  }
  const sheet = new Canvas(WIDTH, y + row)
  for (const { id, frames, w } of all) frames.forEach((frame, i) => sheet.paste(frame, spots[id]![0] + i * w, spots[id]![1]))
  return { sheet, spots }
}

const [preview, ids] = process.argv.slice(2)
const wanted = PROPS.filter(({ id }) => !ids || ids.split(',').includes(id))
const twice = PROPS.map(({ id }) => id).filter((id, i, all) => all.indexOf(id) !== i)
if (twice.length) throw new Error(`Drawn twice: ${twice.join()}`)
const { sheet, spots } = pack(wanted.map(draw))
if (preview) {
  const zoom = 3
  const out = new Canvas(sheet.width * zoom, sheet.height * zoom)
  for (let i = 0; i < out.data.length; i += 4) out.data.set([74, 86, 120, 255], i)
  out.paste(sheet, 0, 0, zoom)
  writeFileSync(preview, encodePng(out))
} else {
  limitPalette(sheet, COLORS)
  const png = encodePng(sheet)
  writeFileSync(path.join(ROOT, 'public/battle/props.png'), png)
  const lines = Object.entries(spots).sort(([a], [b]) => a.localeCompare(b)).map(([id, spot]) => `  "${id}": [${spot.join(', ')}]`)
  writeFileSync(path.join(ROOT, 'src/features/battle/fx/show/props.json'), `{\n${lines.join(',\n')}\n}\n`)
  console.log(`${wanted.length} things, ${sheet.width} by ${sheet.height}, ${(png.length / 1024).toFixed(1)} KB`)
}
