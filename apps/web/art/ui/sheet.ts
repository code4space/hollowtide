// Usage: node art/ui/sheet.ts out.png [names], frames stretched the way the browser does it
import { writeFileSync } from 'node:fs'
import { hex } from '../kit/color.ts'
import { Canvas, encodePng } from '../kit/png.ts'
import { FRAMES } from './index.ts'

const [out = 'ui.png', ...wanted] = process.argv.slice(2)
const ZOOM = 4
const SIZES = [[Number(process.env.W ?? 110), Number(process.env.H ?? 44)], [46, 16]] as const

function stretch(source: Canvas, { top, right, bottom, left }: { top: number; right: number; bottom: number; left: number }, width: number, height: number) {
  const target = new Canvas(width, height)
  const from = (at: number, size: number, full: number, start: number, end: number) => {
    if (at < start) return at
    if (at >= size - end) return full - (size - at)
    const [middle, period] = [size - start - end, full - start - end]
    return start + ((((at - start - Math.floor((middle - period) / 2)) % period) + period) % period)
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b, a] = source.get(from(x, width, source.width, left, right), from(y, height, source.height, top, bottom))
    if (a) target.set(x, y, [r, g, b], a)
  }
  return target
}

const names = Object.keys(FRAMES).filter((name) => !wanted.length || wanted.includes(name))
const [cellW, cellH] = [(SIZES[0][0] + SIZES[1][0] + 40) * ZOOM, (SIZES[0][1] + 20) * ZOOM]
const columns = 2
const sheet = new Canvas(cellW * columns, cellH * Math.ceil(names.length / columns))
for (let y = 0; y < sheet.height; y++) for (let x = 0; x < sheet.width; x++) sheet.set(x, y, hex((Math.floor(x / 24) + Math.floor(y / 24)) % 2 ? '#7fb0b8' : '#88b8bf'))

function overlay(source: Canvas, left: number, top: number) {
  for (let y = 0; y < source.height * ZOOM; y++) for (let x = 0; x < source.width * ZOOM; x++) {
    const [r, g, b, a] = source.get(Math.floor(x / ZOOM), Math.floor(y / ZOOM))
    if (!a) continue
    const under = sheet.get(left + x, top + y)
    sheet.set(left + x, top + y, [r, g, b].map((c, i) => Math.round(under[i]! + (c - under[i]!) * (a / 255))))
  }
}

names.forEach((name, index) => {
  const { draw, slice, back } = FRAMES[name]!
  const image = draw()
  let left = (index % columns) * cellW + 10 * ZOOM
  const top = Math.floor(index / columns) * cellH + 8 * ZOOM
  for (const [width, height] of SIZES) {
    const shown = stretch(image, slice, width + 6, height + 8)
    if (back) for (let y = 3; y < height + 3; y++) for (let x = 3; x < width + 3; x++) if (!shown.get(x, y)[3]) shown.set(x, y, hex(back))
    overlay(shown, left, top)
    left += (width + 20) * ZOOM
  }
})
writeFileSync(out, encodePng(sheet))
console.log(names.join(', '))
