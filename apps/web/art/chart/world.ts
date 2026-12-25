// Usage: node art/chart/world.ts out.png 2 drybell vane, islands on their sea, two in a row
import { writeFileSync } from 'node:fs'
import { Canvas, encodePng } from '../kit/png.ts'
import { PIECES } from './pieces.ts'

const [out = 'world.png', size = '2', ...ids] = process.argv.slice(2)
const zoom = Number(size)
const worlds = ids.map((id) => {
  const [ground, sea] = [PIECES[`ground-${id}`]!(), PIECES[`sea-${id}`]!()]
  const board = new Canvas(ground.width, ground.height)
  for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) {
    const [r, g, b, a] = ground.get(x, y)
    const under = sea.get(x % sea.width, y % sea.height)
    board.set(x, y, [r, g, b].map((value, i) => Math.round(under[i]! + (value - under[i]!) * (a / 255))))
  }
  return board
})
const [{ width, height }] = worlds as [Canvas]
const big = new Canvas(width * zoom * Math.min(2, worlds.length), height * zoom * Math.ceil(worlds.length / 2))
worlds.forEach((world, i) => big.paste(world, (i % 2) * width * zoom, Math.floor(i / 2) * height * zoom, zoom))
writeFileSync(out, encodePng(big))
