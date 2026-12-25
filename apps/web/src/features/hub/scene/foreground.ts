import type { Atlas } from './atlas'
import type { Camera } from './camera'
import type { Ctx } from './canvas'

const WIDE_ENOUGH = 520

// Dark things close to us, held by the corners of the view
export function drawForeground(ctx: Ctx, atlas: Atlas, { width, layout }: Camera, floor: number, time: number) {
  if (width < WIDE_ENOUGH || layout.name !== 'wide') return
  const sway = (part: number) => Math.sin(time * 0.8 + part * 1.6) * (1 - part) * 3
  atlas.sway(ctx, 'near-reeds', 20, floor + 34, 9, sway)
  atlas.draw(ctx, 'near-post', width + 6, floor + 66)
  const [sleeper] = atlas.marks('near-post', 'sleeper')
  if (sleeper) atlas.draw(ctx, 'gull-stand', width + 6 + sleeper[0], floor + 66 + sleeper[1] + (Math.sin(time * 1.4) > 0 ? 0 : 1))
}
