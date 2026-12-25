import type { Charm } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { clamp, during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing, drawShadow } from '../../../stage/glow'
import { GIVES, LAID } from '../show/deciding'
import type { Act } from '../show/Director'
import { mannerFor, type Manner } from './manners'
import { partingOf } from './partings'

const SIZE = 32
// Where the bait lies
export const LANDS: Spot = [-38, 6]
const GLOW = [135, 108, 54] as const
const GOLD = '#ffe9a0'
const TURNS = 8
const FADES = 1.2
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

interface Place { x: number; y: number; turn: number; fade?: number }
type Baited = Extract<Act, { charm: Charm }>
type Answer = Extract<Act, { kind: 'answer' }>
const isBaited = (act: Act): act is Baited => 'charm' in act
const LYING: Place = { x: LANDS[0], y: LANDS[1] - 12, turn: 0 }

// The charm on its way from the belt to the ground, and to its new owner
export class Bait {
  private from: Spot = [0, 0]
  private pool: Spot = [0, 0]

  look(from: Spot, pool: Spot) {
    for (const charm of Object.keys(CHARM_COLORS) as Charm[]) pictureOf(charm)
    this.from = from
    this.pool = pool
  }

  // Null once it is gone
  private placeOf(act: Baited, t: number): Place | null {
    if (act.kind === 'answer') return this.answered(act, t)
    if (act.kind !== 'bait' || t >= LAID) return LYING
    const share = t / LAID
    const { x, y } = LYING
    return { x: this.from[0] + (x - this.from[0]) * share, y: this.from[1] + (y - this.from[1]) * share - Math.sin(share * Math.PI) * 84, turn: Math.floor(share * TURNS) }
  }

  private answered({ guest: { id, refusals, nature }, result }: Answer, t: number): Place | null {
    const { x, y } = LYING
    if (result.caught) {
      const share = glide(during(t, 0, GIVES))
      return t < GIVES ? { x: x + (6 - x) * share, y: y - share * 34, turn: 0 } : null
    }
    // Nobody wanted it, unless somebody wanted only that
    if (result.escaped) return partingOf(nature).steals && t > 0.4 ? null : t < FADES * 2 ? { ...LYING, fade: clamp((FADES * 2 - t) / FADES) } : null
    return this.refused(mannerFor(id, refusals), t)
  }

  private refused(manner: Manner, t: number): Place | null {
    const share = t / LOST[manner]
    if (share >= 1) return null
    const { x, y } = LYING
    const off = during(share, manner === 'bite' ? 0.45 : 0.22, 1)
    if (manner === 'kick') return { x: x + (this.pool[0] - x) * off, y: y + (this.pool[1] - y) * off - Math.sin(off * Math.PI) * 46, turn: Math.floor(off * 7) }
    if (manner === 'sneeze') return { x: x - off * 190, y: y - Math.sin(off * 2.4) * 34, turn: Math.floor(off * 11) }
    return { x: x + 14 * during(share, 0, 0.3), y: y - 18 * during(share, 0, 0.3), turn: 0 }
  }

  // Each beat of the decision lays one more ring around its feet
  drawLight(ctx: Ctx, act: Act, t: number, x: number, y: number) {
    if (act.kind !== 'decide') return
    const { beat, beats } = act.plan
    for (let i = 0; i < beats; i++) {
      const share = (t - i * beat) / beat
      if (share < 0) break
      const reach = 44 + (1 - glide(Math.min(1, share * 2))) * 22 + (i + 1) * 4
      drawRing(ctx, x, y + 9, reach, reach * 0.24, share < 1 ? '#fffbe0' : GOLD, share < 1 ? 0.4 + share * 0.6 : 0.75, share < 0.5 ? 7 : 0)
    }
  }

  draw(ctx: Ctx, act: Act, t: number, x: number, y: number) {
    if (!isBaited(act)) return
    const place = this.placeOf(act, t)
    const image = pictureOf(act.charm)
    if (!place || !image.complete || !image.naturalWidth) return
    const [cx, cy] = [Math.round(x + place.x), Math.round(y + place.y)]
    if (place === LYING) drawShadow(ctx, cx + 1, cy + 12, 11, 3, '#0a1a28', 0.4)
    drawGlow(ctx, cx, cy, 26, GLOW, (place.fade ?? 1) * (0.55 + Math.sin(t * 5) * 0.2))
    ctx.save()
    ctx.globalAlpha = place.fade ?? 1
    ctx.translate(cx, cy)
    ctx.rotate((place.turn % 4) * (Math.PI / 2))
    ctx.drawImage(image, -SIZE / 2, -SIZE / 2)
    ctx.restore()
  }
}
