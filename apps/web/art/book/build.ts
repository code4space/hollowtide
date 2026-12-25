// Usage: node art/book/build.ts [frames|wax|table|trail|grounds|pencil]
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng, type Canvas } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import { cover, marker, ribbon } from './cover.ts'
import { ground, VIEWS, whole } from './grounds.ts'
import { CHAPTERS } from './inks.ts'
import { blots, drifter, pencil } from './kin.ts'
import { initial, inkblot, page, slip, stuck, torn } from './paper.ts'
import { table } from './table.ts'
import { trail } from './trail.ts'
import { seal } from './wax.ts'

const PUBLIC = path.join(import.meta.dirname, '../../public')
let total = 0

function save(name: string, canvas: Canvas, colors = 250) {
  limitPalette(canvas, colors)
  const png = encodePng(canvas)
  const file = path.join(PUBLIC, 'book', `${name}.png`)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, png)
  total += png.length
}

const PARTS: Record<string, () => void | Promise<void>> = {
  frames() {
    save('cover', cover())
    save('marker', marker())
    for (const side of ['left', 'right', 'single'] as const) save(`page-${side}`, page(side))
    for (const name of ['contents', 'index', ...CHAPTERS] as const) for (const open of [false, true]) save(`ribbon/${name}${open ? '-open' : ''}`, ribbon(name, open))
    for (const [name, paint] of Object.entries({ slip, stuck, torn, inkblot, initial, blots, drifter })) save(name, paint())
  },
  wax() {
    for (const name of CHAPTERS) save(`seal/${name}`, seal(name))
    for (const half of ['whole', 'left', 'right'] as const) save(`seal/secret-${half}`, seal('secret', half))
  },
  table: () => save('table', table(), 120),
  trail() {
    save('trail', trail(false))
    save('trail-walked', trail(true))
  },
  async grounds() {
    for (const [n, place] of CHAPTERS.entries()) {
      const scenery = await whole(place)
      for (const [name, view] of Object.entries(VIEWS)) save(`ground/${place}-${name}`, ground(scenery, view, n * 7 + name.length), 48)
    }
  },
  pencil() {
    const kin = path.join(PUBLIC, 'creatures')
    for (const sprite of readdirSync(kin)) save(`pencil/${sprite}`, pencil(path.join(kin, sprite, 'sheet.png')))
  },
}

const wanted = process.argv.slice(2)
for (const [name, build] of Object.entries(PARTS)) {
  if (wanted.length && !wanted.includes(name)) continue
  total = 0
  await build()
  console.log(`${name}: ${(total / 1024).toFixed(1)} KB`)
}
