// Usage: node art/scenes/mill/build.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { toHex } from '../../kit/color.ts'
import { encodePng } from '../../kit/png.ts'
import { limitPalette } from '../kit/color.ts'
import { Layer, type Point } from '../kit/layer.ts'
import { FAR } from '../home/far.ts'
import { encodeIndexed, join } from '../home/indexed.ts'
import type { Sprite } from '../home/kit.ts'
import { AIR, HOURS, MOODS } from '../home/moods.ts'
import { GROUND } from '../home/quay.ts'
import { FLOOR } from './floor.ts'
import { FOLK } from './folk.ts'
import { HOUSE } from './house.ts'
import { view } from './view.ts'
import { SMALL, YARD } from './yard.ts'

const OUT = path.join(import.meta.dirname, '../../../public/scenes/mill')
// Sheet names are those the harbour's atlas knows
const [FLATS] = GROUND
const SHEETS: Record<string, readonly Sprite[]> = { far: FAR, town: HOUSE, ground: [FLATS!, ...FLOOR], camp: YARD, ferry: FOLK, near: SMALL }

interface Drawn { sprite: Sprite; views: Layer[]; left: number; top: number; width: number; height: number }

// Empty margins are cut, the same in every mood
function draw(sprite: Sprite): Drawn {
  const views = HOURS.map((hour) => {
    const layer = new Layer(sprite.width, sprite.height)
    sprite.draw(layer, MOODS[hour])
    return layer
  })
  const [first] = views as [Layer]
  let [left, top, right, bottom] = [sprite.width, sprite.height, 0, 0]
  for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) if (first.has(x, y)) {
    ;[left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  }
  return { sprite, views, left, top, width: right - left + 1, height: bottom - top + 1 }
}

function pack(items: readonly Drawn[]) {
  const wide = Math.max(256, ...items.map(({ width }) => width), Math.ceil(Math.sqrt(items.reduce((sum, { width, height }) => sum + width * height, 0)) * 1.15))
  const spots = new Map<Drawn, Point>()
  let [x, y, shelf] = [0, 0, 0]
  for (const item of [...items].sort((a, b) => b.height - a.height)) {
    if (x + item.width > wide) [x, y, shelf] = [0, y + shelf, 0]
    spots.set(item, [x, y])
    x += item.width
    shelf = Math.max(shelf, item.height)
  }
  return { width: wide, height: y + shelf, spots }
}

mkdirSync(OUT, { recursive: true })
const sprites: Record<string, unknown> = {}
const palettes: Record<string, string[]> = {}
let total = 0
const write = (name: string, content: Buffer | string) => {
  writeFileSync(path.join(OUT, name), content)
  total += content.length
  console.log(`${name}: ${(content.length / 1024).toFixed(1)} KB`)
}
for (const [sheet, list] of Object.entries(SHEETS)) {
  const items = list.map(draw)
  const { width, height, spots } = pack(items)
  const pages = HOURS.map(() => new Layer(width, height))
  for (const item of items) {
    const [x, y] = spots.get(item)!
    pages.forEach((page, i) => {
      const view = item.views[i]!
      for (let dy = 0; dy < item.height; dy++) for (let dx = 0; dx < item.width; dx++)
        if (view.has(item.left + dx, item.top + dy)) page.set(x + dx, y + dy, view.color(item.left + dx, item.top + dy))
    })
    const { name, foot, marks } = item.sprite
    if (sprites[name]) throw new Error(`Two sprites are called ${name}`)
    sprites[name] = { sheet, at: [x, y, item.width, item.height], foot: [Math.round(foot[0]) - item.left, Math.round(foot[1]) - item.top], ...(marks && { marks }) }
  }
  const joint = join(pages)
  palettes[sheet] = joint.palettes.map((palette) => palette.map((color) => toHex(color).slice(1)).join(''))
  write(`${sheet}.png`, encodeIndexed(joint, joint.palettes[HOURS.indexOf('day')]!))
}
const inks = HOURS.map((hour) => {
  const { sky, sea, glint, star, orb, smoke, foam, rim, shade, lamp, window, cream, coral, teal } = MOODS[hour]
  const ramps = { sky, sea, orb, smoke, foam, pane: [window.pane, window.bright, window.frame], cloth: [...cream, ...coral, ...teal], one: [glint, star, rim, shade, lamp.glass, lamp.core] }
  return Object.fromEntries(Object.entries(ramps).map(([name, ramp]) => [name, ramp.map(toHex)]))
})
write('scene.json', JSON.stringify({ hours: HOURS, air: HOURS.map((hour) => AIR[hour]), inks, sprites, palettes }))
const still = view()
limitPalette(still, 128)
write('view.png', encodePng(still))
console.log(`Total ${(total / 1024).toFixed(1)} KB`)
