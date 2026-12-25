import type { Charm } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import type { Act } from '../show/Director'
import { GIVES } from '../show/throwing'
import { mannerFor, type Manner } from './manners'

const SIZE = 32
const LANDS: Spot = [-36, 4]
const GLOW = [135, 108, 54] as const
const GOLD = '#ffe9a0'
// Seconds until the charm is gone for good
export const LOST: Record<Manner, number> = { kick: 0.8, sneeze: 0.8, bite: 0.62 }
export const CHARM_COLORS: Record<Charm, readonly string[]> = {
  reed: ['#eee39a', '#e0604f', '#9ea257'], shell: ['#ffe2d2', '#ea8a78', '#fff6ea'], pearl: ['#ffffff', '#e6e2f2', '#a397c8'], moon: ['#ffe9a4', '#fffbe0', '#d39b45'],
}

const pictures = new Map<Charm, HTMLImageElement>()
function pictureOf(charm: Charm) {
  const known = pictures.get(charm)
  if (known) return known
  const image = new Image()
  image.src = resourceIcon(charm)
  pictures.set(charm, image)
  return image
}

interface Place { x: number; y: number; turn: number }
type Thrown = Extract<Act, { kind: 'offer' | 'answer' }>

// The charm between the belt and its new owner
export class Offer {
  private from: Spot = [0, 0]
  private pool: Spot = [0, 0]

  look(from: Spot, pool: Spot) {
    for (const charm of Object.keys(CHARM_COLORS) as Charm[]) pictureOf(charm)
    this.from = from
    this.pool = pool
  }

  // Null once it is gone
  private placeOf(act: Act, t: number): Place | null {
    const [lx, ly] = LANDS
    if (act.kind === 'offer') {
      const { flight } = act.plan
      if (t >= flight) return { x: lx + 3, y: ly - 22 - Math.round(Math.sin((t - flight) * 5) * 3), turn: 0 }
      const share = t / flight
      return { x: this.from[0] + (lx - this.from[0]) * share, y: this.from[1] + (ly - this.from[1]) * share - Math.sin(share * Math.PI) * 92, turn: Math.floor(share * 8) }
    }
    if (act.kind !== 'answer') return null
    if (act.result.caught) {
      const share = glide(during(t, 0, GIVES))
      return t < GIVES ? { x: lx + (6 - lx) * share, y: ly - 22 - share * 24, turn: 0 } : null
    }
    return this.refused(mannerFor(act.guest.id, act.guest.failedThrows), t)
  }

  private refused(manner: Manner, t: number): Place | null {
    const share = t / LOST[manner]
    if (share >= 1) return null
    const [lx, ly] = LANDS
    const off = during(share, manner === 'bite' ? 0.45 : 0.22, 1)
    if (manner === 'kick') return { x: lx + (this.pool[0] - lx) * off, y: ly - 20 + (this.pool[1] - ly + 20) * off - Math.sin(off * Math.PI) * 46, turn: Math.floor(off * 7) }
    if (manner === 'sneeze') return { x: lx - off * 190, y: ly - 20 - Math.sin(off * 2.4) * 34, turn: Math.floor(off * 11) }
    return { x: lx + 14 * during(share, 0, 0.3), y: ly - 22 - 10 * during(share, 0, 0.3), turn: 0 }
  }

  // Each beat lays one more ring around its feet
  drawLight(ctx: Ctx, act: Act, t: number, x: number, y: number) {
    if (act.kind !== 'offer' || t < act.plan.flight) return
    const { flight, beat, beats } = act.plan
    for (let i = 0; i < beats; i++) {
      const share = (t - flight - i * beat) / beat
      if (share < 0) break
      const reach = 44 + (1 - glide(Math.min(1, share * 2))) * 22 + (i + 1) * 3
      drawRing(ctx, x, y + 1, reach, reach * 0.24, share < 1 ? '#fffbe0' : GOLD, share < 1 ? 0.4 + share * 0.6 : 0.75, share < 0.5 ? 7 : 0)
    }
    const place = this.placeOf(act, t)!
    ctx.fillStyle = GOLD
    for (let i = 0; i <= 14; i++) {
      const share = i / 14
      if ((i + Math.floor(t * 14)) % 4 > 1) continue
      ctx.fillRect(Math.round(x + place.x + (2 - place.x) * share), Math.round(y + place.y + (-34 - place.y) * share + Math.sin(share * Math.PI) * 9), 1, 1)
    }
  }

  draw(ctx: Ctx, act: Act, t: number, x: number, y: number) {
    const place = this.placeOf(act, t)
    if (!place) return
    const image = pictureOf((act as Thrown).charm)
    if (!image.complete || !image.naturalWidth) return
    const [cx, cy] = [Math.round(x + place.x), Math.round(y + place.y)]
    drawGlow(ctx, cx, cy, 26, GLOW, act.kind === 'offer' ? 0.6 + Math.sin(t * 7) * 0.25 : 0.6)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((place.turn % 4) * (Math.PI / 2))
    ctx.drawImage(image, -SIZE / 2, -SIZE / 2)
    ctx.restore()
  }
}
