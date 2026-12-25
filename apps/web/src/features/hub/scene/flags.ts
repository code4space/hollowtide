import type { Atlas } from './atlas'
import type { Ctx } from './canvas'
import type { Layout } from './layouts'

const NAP = 7

// Breathes, shifts his weight, blinks
export function drawPerrin(ctx: Ctx, atlas: Atlas, x: number, y: number, time: number, warmth: number) {
  const share = (time % NAP) / NAP
  const name = time % 4.3 > 4.14 ? 'perrin-blink' : share > 0.8 ? 'perrin-c' : Math.floor(time * 0.9) % 2 ? 'perrin-b' : 'perrin-a'
  atlas.drawLit(ctx, name, x, y, { warmth, flip: true })
}

export function drawFlags(ctx: Ctx, atlas: Atlas, layout: Layout, left: number, top: number, time: number, tide: boolean) {
  const flap = (part: number) => Math.sin(time * 5 - part * 5) * part * 2.4
  const ring = layout.beyond.find(({ name }) => name === 'ring')
  if (ring && !tide) for (const [x, y] of atlas.marks('ring', 'flags')) atlas.sway(ctx, 'flag', ring.x + x - left, ring.y + y - top, 3, flap, { across: true })
  // The town dresses up for the sea
  for (const [x, y] of tide ? [...layout.bunting, ...layout.feast] : layout.bunting) {
    atlas.sway(ctx, 'bunting', x - left, y - top, 8, (part) => Math.sin(time * 2.2 - part * 9 + x) * Math.sin(part * Math.PI) * 1.6, { across: true })
  }
}
