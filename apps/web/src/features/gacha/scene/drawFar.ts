import type { Art } from '../../../stage/art'
import type { Ctx } from '../../../stage/canvas'
import type { Layout } from './layout'

const CLOUDS = [
  { name: 'cloud-a', speed: 0.7, from: -150, up: 34 },
  { name: 'cloud-b', speed: 1.1, from: 170, up: 44 },
  { name: 'cloud-c', speed: 0.5, from: 60, up: 22 },
]
const ROUND = 1000

interface Place { width: number; far: number; mid: number; floor: number; time: number }

// Everything behind the clearing: sky, sea, land and the last trees
export function drawFar(ctx: Ctx, art: Art, layout: Layout, { width, far, mid, floor, time }: Place) {
  const horizon = floor - 93
  art.paintSky(ctx, width, horizon + 2)
  for (const { name, speed, from, up } of CLOUDS) {
    art.draw(ctx, name, far + ((from + time * speed + ROUND / 2) % ROUND) - ROUND / 2, horizon - up)
  }
  art.draw(ctx, 'sea', far, horizon)
  art.draw(ctx, 'land', far, horizon)
  for (const thing of layout.beyond) art.draw(ctx, thing.name, mid + thing.x, floor + thing.y, thing)
}
