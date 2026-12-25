// Usage: node art/preview.ts out.png creatures/tide [ids]
import { writeFileSync } from 'node:fs'
import { hex } from './kit/color.ts'
import { Canvas, encodePng } from './kit/png.ts'
import { FRAME, FRAMES, renderIcon, renderPortrait, renderSheet } from './kit/render.ts'
import type { Creature } from './kit/rig.ts'

const ZOOM = 3
const CARD = 320
const CELL = FRAME * ZOOM
// Column and row of each frame worth judging
const SHOWN = [[0, 0], [7, 0], [9, 0], [11, 0], [0, 1], [9, 1]] as const

const [out = 'preview.png', file = 'creatures/index', ...ids] = process.argv.slice(2)
const module = (await import(`./${file}.ts`)) as Record<string, Creature[]>
const all = Object.values(module).find(Array.isArray) ?? []
const chosen = ids.length ? all.filter(({ id }) => ids.includes(id)) : all
const sheet = new Canvas(CARD + SHOWN.length * CELL, Math.max(1, chosen.length) * CELL)
for (let y = 0; y < sheet.height; y++) for (let x = 0; x < sheet.width; x++) sheet.set(x, y, hex(x < CARD ? '#e9dcc0' : '#8fc7c2'))
chosen.forEach((creature, row) => {
  const top = row * CELL
  const frames = renderSheet(creature)
  sheet.paste(renderPortrait(creature, 144), 0, top, 2)
  sheet.paste(renderIcon(creature, 48), CARD - 50, top + CELL - 50)
  SHOWN.forEach(([column, line], i) => {
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const [r, g, b, a] = frames.get(column * FRAME + Math.floor(x / ZOOM), line * FRAME + Math.floor(y / ZOOM))
      if (a) sheet.set(CARD + i * CELL + x, top + y, [r, g, b], a)
    }
  })
})
writeFileSync(out, encodePng(sheet))
console.log(`${chosen.length} drawn, ${FRAMES.length} frames each`)
