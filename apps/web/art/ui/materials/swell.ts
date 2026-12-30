import { hex } from '../../kit/color.ts'
import { Canvas } from '../../kit/png.ts'
import { put } from '../kit.ts'

const WIDTH = 96
const HEIGHT = 64
const TAU = Math.PI * 2
const FOAM = hex('#fffdf5')
const WATER = ['#8fd0d8', '#4fc4b0', '#1f8f8a', '#12706c'].map(hex)
// Four by four, so the wake thins out in whole pixels
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const crest = (y: number) => 7 + Math.round(4 * Math.sin((y / HEIGHT) * TAU) + 2 * Math.sin((y / HEIGHT) * TAU * 3 + 1))
const isLeft = (x: number, y: number, share: number) => share * 16 > BAYER[(y % 4) * 4 + (x % 4)]!

// Runs to the left, crest first. Repeats downwards
export function swell(): Canvas {
  const canvas = new Canvas(WIDTH, HEIGHT)
  for (let y = 0; y < HEIGHT; y++) for (let x = crest(y); x < WIDTH; x++) {
    const depth = x - crest(y)
    const along = depth / (WIDTH - crest(y))
    if (depth < 3) put(canvas, x, y, FOAM)
    else if (isLeft(x, y, 1.15 - along * 1.2)) {
      const lace = depth < 26 && (depth + Math.round(3 * Math.sin((y / HEIGHT) * TAU * 2))) % 9 === 0
      put(canvas, x, y, lace ? FOAM : WATER[Math.min(3, Math.floor(along * 5))]!)
    }
  }
  return canvas
}
