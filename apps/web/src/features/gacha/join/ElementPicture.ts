import type { Element } from '@hollowtide/contracts'
import { bayer, clamp, during, glide, makeSheet, pack, paintPixels, type RGB, type Sheet } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { shockwave } from '../../../stage/strokes'
import { materialOf } from '../approach/materials'
import { drawRays } from '../scene/Rays'
import { css, dimmed, lifted } from '../scene/tierLight'
import type { Booth } from './booth'
import { airOf, mix, paintFlash, paintGuest, paintReflection, type Instant, type Picture } from './picture'

const BANDS = 7
const NIGHT: RGB = [6, 6, 18]

// Light that stands behind it, a floor that shines
function backdropOf(width: number, height: number, { x, y }: Booth, element: Element): Sheet {
  const { dusk, halo } = LOOKS[element]
  const [deep, bright] = [mix(NIGHT, dusk, 0.8), mix(dusk, halo, 0.72)]
  const sheet = makeSheet(width, height)
  const floor = y + 5
  paintPixels(sheet, (px, py) => {
    const below = py > floor
    // The floor shows the light once more, flatter and darker
    const far = Math.hypot((px - x) / 1.25, below ? (py - floor) * 2.6 + 34 : py - (y - 38))
    const share = clamp(1 - far / 178) ** 1.25 * (below ? 0.62 : 1)
    const step = Math.floor(share * BANDS + bayer(px, py) * 0.85) / BANDS
    return pack(mix(deep, bright, Math.min(1, step)).map(Math.round) as unknown as RGB)
  })
  return sheet
}

// From a shape against the light to a body made of it
const STEPS = 4
const RINGS: Record<number, readonly number[]> = { 3: [], 4: [60], 5: [58, 82] }

// Tiers 3 to 5: a stage made of its own element. The rings it answered come back as a halo
export function elementPicture({ guest, view, booth }: Pick<Instant, 'guest' | 'view' | 'booth'>): Picture {
  const [first, second = first] = guest.elements as [Element, Element?]
  const look = LOOKS[first]
  const back = backdropOf(view.width, view.height, booth, first)
  const rings = (RINGS[guest.tier] ?? []).map((reach, i) => ({ reach, material: materialOf(i ? second : first), side: i ? -1 : 1 }))
  const inkAt = (light: number) => css(mix(mix(NIGHT, look.dusk, 0.3), lifted(look.halo, 0.75), Math.ceil(light * STEPS) / STEPS))
  const plenty = guest.tier === 3 ? 0.6 : guest.tier === 4 ? 0.85 : 1

  const halo = ({ ctx, x, y, time, after }: Instant) => {
    for (const [i, { reach, material: { adorn, inks, light }, side }] of rings.entries()) {
      const open = glide(clamp((after - i * 0.12) / 0.5))
      if (open <= 0) continue
      const r = reach * (open + Math.sin(open * Math.PI) * 0.16)
      drawGlow(ctx, x, y - 38, Math.round(r), dimmed(light, 0.4), 0.7)
      adorn(ctx, { x, y: y - 38, r, t: time * side, inks })
    }
  }

  return {
    draw(at) {
      const { ctx, x, y, told, after, time, script } = at
      const landed = after >= 0
      ctx.drawImage(back.canvas, 0, 0)
      // In the beginning there is hardly any light
      const dawn = landed ? 1 : 0.25 + told * 0.75
      ctx.globalAlpha = 1 - dawn
      ctx.fillStyle = css(NIGHT)
      ctx.fillRect(0, 0, at.view.width, at.view.height)
      ctx.globalAlpha = 1
      drawRays(ctx, x, y - 36, look.halo, (landed ? 0.8 : told * 0.6) * (0.5 + script.grade * 0.16), time)
      const air = airOf(at, glide(during(told, 0, 0.7)), during(told, 0.4, 1), plenty)
      if (!landed) look.backdrop?.({ ...air, inside: true })
      halo(at)
      look.behind({ ...air, inside: !landed })
      if (landed) paintReflection(at, 0.16)
      shockwave(air, look.waves.inks, look.waves.reach, 'back')
      // A shape first, then a body of light, then itself
      if (landed) paintGuest(at, { lift: Math.sin(clamp(after / 0.32) * Math.PI) * 10, lit: { ink: css(lifted(look.halo, 0.7)), share: 1 - during(after, 0, 0.3) } })
      else at.body.draw(ctx, x, y, { lit: { ink: inkAt(during(told, 0.72, 1)), share: 1 }, tall: 1 - Math.sin(during(told, 0.78, 1) * Math.PI) * 0.06 })
      shockwave(air, look.waves.inks, look.waves.reach, 'front')
      look.before({ ...air, bare: !landed })
      if (second !== first && landed && guest.tier === 5) LOOKS[second].before({ ...air, bare: true, plenty: plenty * 0.6, moment: { ...air.moment, after: after - 0.16 } })
      paintFlash(at, css(lifted(look.halo, 0.7)))
    },
    happen({ motes, x, y, booth: { width, height }, after }, passed, dt) {
      if (passed(0)) motes.burst(x, y - 36, 30 + guest.tier * 8, look.waves.inks, { force: 120, life: 1.1, pull: 120, up: 0.5, size: 2 })
      // It keeps drifting through the light
      if (after > 0 && motes.random() < dt * (4 + guest.tier * 2)) {
        motes.add({ x: x + (motes.random() - 0.5) * width * 1.3, y: y + 10 - motes.random() * height * 0.8, vx: 0, vy: -8 - motes.random() * 10, life: 2.4, size: 1, color: look.waves.inks[motes.random() < 0.4 ? 0 : 1]!, sway: 9 })
      }
    },
  }
}
