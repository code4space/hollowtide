// Usage: node art/chart/sheet.ts out.png [zoom] [names], shows pieces on paper, wood and sea
import { writeFileSync } from 'node:fs'
import { hex } from '../kit/color.ts'
import { Canvas, encodePng } from '../kit/png.ts'
import { PIECES } from './pieces.ts'

const [WIDTH, GAP] = [1500, 10]
const GROUNDS: Record<string, string> = { desk: '#372024', world: '#6f9a86' }
const [out = 'chart.png', size = '3', ...wanted] = process.argv.slice(2)
const zoom = Number(size)
const images = Object.entries(PIECES).filter(([name]) => !wanted.length || wanted.some((word) => name.startsWith(word))).map(([name, draw]) => ({ name, image: draw() }))

const spots: { left: number; top: number; index: number }[] = []
let [left, top, shelf] = [GAP, GAP, 0]
images.forEach(({ image }, index) => {
  if (left + image.width * zoom + GAP > WIDTH) [left, top, shelf] = [GAP, top + shelf + GAP, 0]
  spots.push({ left, top, index })
  left += image.width * zoom + GAP
  shelf = Math.max(shelf, image.height * zoom)
})
const board = new Canvas(WIDTH, top + shelf + GAP)
const base = hex(GROUNDS[process.env.ON ?? ''] ?? '#e6cf9d')
for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) board.set(x, y, base)
for (const spot of spots) {
  const { image } = images[spot.index]!
  for (let y = 0; y < image.height * zoom; y++) for (let x = 0; x < image.width * zoom; x++) {
    const [r, g, b, a] = image.get(Math.floor(x / zoom), Math.floor(y / zoom))
    if (!a) continue
    const under = board.get(spot.left + x, spot.top + y)
    board.set(spot.left + x, spot.top + y, [r, g, b].map((c, i) => Math.round(under[i]! + (c - under[i]!) * (a / 255))))
  }
}
writeFileSync(out, encodePng(board))
console.log(images.map(({ name, image }) => `${name} ${image.width}x${image.height}`).join(', '))
