import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../../kit/png.ts'
import { limitPalette } from '../kit/color.ts'
import { Layer, type Point } from '../kit/layer.ts'

export interface Piece {
  name: string
  width: number
  height: number
  // The point that lands on x, y in the game
  foot: Point
  draw: (layer: Layer) => void
  // Spots the game needs, from the foot
  marks?: Record<string, readonly Point[]>
}

export const piece = (name: string, width: number, height: number, foot: Point, draw: Piece['draw'], marks?: Piece['marks']): Piece => ({ name, width, height, foot, draw, ...(marks && { marks }) })

interface Drawn { piece: Piece; layer: Layer; left: number; top: number; width: number; height: number }

function trim(item: Piece): Drawn {
  const layer = new Layer(item.width, item.height)
  item.draw(layer)
  let [left, top, right, bottom] = [item.width, item.height, 0, 0]
  for (let y = 0; y < item.height; y++) for (let x = 0; x < item.width; x++) if (layer.has(x, y)) {
    ;[left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  }
  return { piece: item, layer, left, top, width: right - left + 1, height: bottom - top + 1 }
}

// Shelves, tallest first
function pack(items: readonly Drawn[]) {
  const area = items.reduce((sum, { width, height }) => sum + width * height, 0)
  const wide = Math.max(Math.ceil(Math.sqrt(area) * 1.1), ...items.map(({ width }) => width))
  let [x, y, shelf] = [0, 0, 0]
  const spots = new Map<Drawn, Point>()
  for (const item of [...items].sort((a, b) => b.height - a.height)) {
    if (x + item.width > wide) [x, y, shelf] = [0, y + shelf, 0]
    spots.set(item, [x, y])
    x += item.width
    shelf = Math.max(shelf, item.height)
  }
  return { width: wide, height: y + shelf, spots }
}

const PUBLIC = path.join(import.meta.dirname, '../../../public/scenes')
const save = (file: string, content: Buffer | string) => {
  const target = path.join(PUBLIC, file)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, content)
  console.log(`${file}: ${(content.length / 1024).toFixed(1)} KB`)
}

export function saveImage(file: string, width: number, height: number, draw: Piece['draw'], colors = 96) {
  const layer = new Layer(width, height)
  draw(layer)
  limitPalette(layer, colors)
  save(`${file}.png`, encodePng(layer))
}

export function saveSheets(folder: string, sheets: Record<string, readonly Piece[]>, colors = 200) {
  const pieces: Record<string, unknown> = {}
  for (const [sheet, list] of Object.entries(sheets)) {
    const items = list.map(trim)
    const { width, height, spots } = pack(items)
    const page = new Layer(width, height)
    for (const item of items) {
      const [x, y] = spots.get(item)!
      for (let dy = 0; dy < item.height; dy++) for (let dx = 0; dx < item.width; dx++) {
        if (item.layer.has(item.left + dx, item.top + dy)) page.set(x + dx, y + dy, item.layer.color(item.left + dx, item.top + dy))
      }
      const { name, foot, marks } = item.piece
      pieces[name] = { sheet, at: [x, y, item.width, item.height], foot: [Math.round(foot[0]) - item.left, Math.round(foot[1]) - item.top], ...(marks && { marks: rounded(marks) }) }
    }
    limitPalette(page, colors)
    save(`${folder}/${sheet}.png`, encodePng(page))
  }
  save(`${folder}/scene.json`, JSON.stringify(pieces))
}

const rounded = (marks: NonNullable<Piece['marks']>) =>
  Object.fromEntries(Object.entries(marks).map(([name, points]) => [name, points.map(([x, y]) => [Math.round(x), Math.round(y)])]))
