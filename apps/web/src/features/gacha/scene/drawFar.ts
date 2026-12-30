import type { Art } from '../../../stage/art'
import type { Ctx } from '../../../stage/canvas'
import type { Layout } from './layout'
import { drawAurora, drawNight } from './Night'

const CLOUDS = [
  { name: 'cloud-a', speed: 0.7, from: -150, up: 34 },
  { name: 'cloud-b', speed: 1.1, from: 170, up: 44 },
  { name: 'cloud-c', speed: 0.5, from: 60, up: 22 },
]
const ROUND = 1000
const HORIZON = 93

interface SkyPlace { width: number; far: number; floor: number; time: number; night: number; aurora: number }

export function drawSky(ctx: Ctx, art: Art, { width, far, floor, time, night, aurora }: SkyPlace) {
  const horizon = floor - HORIZON
  if (night < 1) {
    art.paintSky(ctx, width, horizon + 2)
    for (const { name, speed, from, up } of CLOUDS) {
      art.draw(ctx, name, far + ((from + time * speed + ROUND / 2) % ROUND) - ROUND / 2, horizon - up)
    }
  }
  const sky = { width, horizon: horizon + 2, time }
  drawNight(ctx, art, { ...sky, power: night })
  drawAurora(ctx, { ...sky, power: aurora })
}

// The held wave, the sea before it, the hills and the last trees
export function drawLand(ctx: Ctx, art: Art, layout: Layout, { far, mid, floor }: { far: number; mid: number; floor: number }) {
  const horizon = floor - HORIZON
  art.draw(ctx, 'wave', far, horizon)
  const [dropX, dropY] = art.marks('wave', 'drop')[0]!
  art.draw(ctx, 'drop', far + dropX, horizon + dropY)
  art.draw(ctx, 'sea', far, horizon)
  art.draw(ctx, 'land', far, horizon)
  for (const thing of layout.beyond) art.draw(ctx, thing.name, mid + thing.x, floor + thing.y, thing)
}
