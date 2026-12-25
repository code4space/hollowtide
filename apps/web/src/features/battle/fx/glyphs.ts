import type { Glyph, Particle } from './particles'

// Rects: x, y, width, height
const SHAPES: Record<Glyph, readonly (readonly [number, number, number, number])[]> = {
  dot: [[0, 0, 1, 1]],
  drop: [[0, -3, 1, 2], [-1, -1, 3, 3], [0, 2, 1, 1]],
  flame: [[0, -4, 1, 2], [-1, -2, 2, 2], [-2, 0, 4, 2], [-1, 2, 2, 1]],
  leaf: [[-3, 0, 2, 1], [-1, -1, 3, 3], [2, 0, 2, 1]],
  streak: [[-6, 0, 5, 1], [-1, -1, 4, 1], [3, 0, 3, 1]],
  rock: [[-2, -3, 4, 1], [-3, -2, 6, 4], [-2, 2, 4, 1]],
  crystal: [[0, -4, 1, 9], [-4, 0, 9, 1], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]],
  bubble: [[-1, -3, 3, 1], [-1, 3, 3, 1], [-3, -1, 1, 3], [3, -1, 1, 3], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]],
  orb: [[-2, -3, 5, 7], [-3, -2, 7, 5]],
  star: [[0, -5, 1, 11], [-5, 0, 11, 1], [-1, -1, 3, 3]],
  plus: [[-1, -3, 2, 6], [-3, -1, 6, 2]],
  chevron: [[0, -2, 1, 2], [-1, -1, 1, 2], [1, -1, 1, 2], [-2, 0, 1, 2], [2, 0, 1, 2]],
  bar: [[-1, -14, 3, 28]],
  crescent: [[-1, -8, 3, 2], [1, -6, 3, 3], [3, -3, 2, 6], [1, 3, 3, 3], [-1, 6, 3, 2]],
  note: [[-2, 2, 3, 2], [0, -4, 1, 7], [1, -4, 2, 1], [2, -3, 1, 2]],
  pillar: [[-3, -12, 6, 2], [-4, -10, 8, 14], [-3, 4, 6, 2]],
  fang: [[-2, -5, 5, 3], [-1, -2, 3, 4], [0, 2, 1, 3]],
  jaw: [[-2, 3, 5, 3], [-1, -1, 3, 4], [0, -4, 1, 3]],
  petal: [[-1, -2, 2, 1], [-2, -1, 4, 2], [-1, 1, 2, 1]],
  feather: [[-3, 1, 2, 1], [-2, 0, 3, 1], [-1, -1, 4, 1], [1, -2, 2, 1]],
  flake: [[0, -2, 1, 5], [-2, 0, 5, 1]],
  hoop: [[-4, -7, 8, 1], [-4, 6, 8, 1], [-7, -4, 1, 8], [6, -4, 1, 8], [-6, -6, 2, 2], [4, -6, 2, 2], [-6, 4, 2, 2], [4, 4, 2, 2]],
  coin: [[-1, -3, 3, 7], [-2, -2, 5, 5]],
}

export function drawParticle(context: CanvasRenderingContext2D, { glyph, color, x, y, size, age, life }: Particle) {
  const rects = SHAPES[glyph]
  const left = life - age
  context.globalAlpha = left < 0.12 ? left / 0.12 : 1
  context.fillStyle = color
  const px = Math.round(x)
  const py = Math.round(y)
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i]!
    context.fillRect(px + rect[0] * size, py + rect[1] * size, rect[2] * size, rect[3] * size)
  }
}
