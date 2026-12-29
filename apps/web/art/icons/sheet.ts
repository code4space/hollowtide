// Usage: node art/icons/sheet.ts out.png [sets or set/name]
import { writeFileSync } from 'node:fs'
import { hex } from '../kit/color.ts'
import { Canvas, encodePng } from '../kit/png.ts'
import { render, SETS } from './sets/index.ts'
import type { Shape } from './kit/shapes.ts'
import { box } from './kit/shapes.ts'

const ZOOM = 6
const WIDTH = 1960
const GAP = 8
const TINY = 16
const [LIGHT, DARK, DESK] = ['#fffbea', '#17142e', '#8fb7b2'].map(hex)

const [out = 'icons.png', ...wanted] = process.argv.slice(2)
const rows: Canvas[] = []

function overlay(target: Canvas, source: Canvas, left: number, top: number, zoom = 1) {
  for (let y = 0; y < source.height * zoom; y++) for (let x = 0; x < source.width * zoom; x++) {
    const [r, g, b, a] = source.get(Math.floor(x / zoom), Math.floor(y / zoom))
    if (!a) continue
    const under = target.get(left + x, top + y)
    target.set(left + x, top + y, [r, g, b].map((c, i) => Math.round(under[i]! + (c - under[i]!) * (a / 255))))
  }
}

// Nearest pixel, as a browser would
function shrink(source: Canvas) {
  const small = new Canvas(TINY, TINY)
  const ratio = Math.max(source.width, source.height) / TINY
  for (let y = 0; y < TINY; y++) for (let x = 0; x < TINY; x++) {
    const [r, g, b, a] = source.get(Math.floor((x + 0.5) * ratio), Math.floor((y + 0.5) * ratio))
    small.set(x, y, [r, g, b], a)
  }
  return small
}

function paint(target: Canvas, shape: Shape, rgb: readonly number[]) {
  for (let y = 0; y < target.height; y++) for (let x = 0; x < target.width; x++) if (shape(x + 0.5, y + 0.5) < 0) target.set(x, y, rgb)
}

for (const [set, icons] of Object.entries(SETS)) {
  const chosen = Object.keys(icons).filter((name) => !wanted.length || wanted.includes(set) || wanted.includes(`${set}/${name}`))
  if (!chosen.length) continue
  const images = chosen.map((name) => render(icons[name]!))
  const lines: Canvas[][] = [[]]
  let left = GAP
  for (const image of images) {
    const width = image.width * ZOOM + GAP
    if (left + width > WIDTH) { lines.push([]); left = GAP }
    lines.at(-1)!.push(image)
    left += width
  }
  for (const line of lines) {
    const tall = Math.max(...line.map(({ height }) => height))
    const row = new Canvas(WIDTH, tall * ZOOM + tall * 2 + GAP * 5)
    const top = tall * ZOOM + GAP * 2
    paint(row, box(0, 0, WIDTH, row.height), DESK!)
    paint(row, box(0, top, WIDTH, top + tall + GAP), LIGHT!)
    paint(row, box(0, top + tall + GAP, WIDTH, row.height - GAP), DARK!)
    let x = GAP
    for (const image of line) {
      paint(row, box(x, GAP / 2, x + image.width * ZOOM / 2, GAP / 2 + image.height * ZOOM), hex('#f3ead2'))
      paint(row, box(x + image.width * ZOOM / 2, GAP / 2, x + image.width * ZOOM, GAP / 2 + image.height * ZOOM), hex('#2a2748'))
      overlay(row, image, x, GAP / 2, ZOOM)
      overlay(row, image, x + 20, top + GAP / 2)
      overlay(row, image, x + 20, top + tall + GAP + GAP / 2)
      const tiny = shrink(image)
      overlay(row, tiny, x + 40 + image.width, top + GAP / 2)
      overlay(row, tiny, x + 40 + image.width, top + tall + GAP + GAP / 2)
      x += image.width * ZOOM + GAP
    }
    rows.push(row)
  }
}

const sheet = new Canvas(WIDTH, rows.reduce((sum, { height }) => sum + height, 0))
rows.reduce((top, row) => { sheet.paste(row, 0, top); return top + row.height }, 0)
writeFileSync(out, encodePng(sheet))
console.log(`${out}: ${sheet.width} by ${sheet.height}`)
