import type { Element } from '@hollowtide/contracts'
import { clamp, during, glide, type Ctx, type RGB } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { bar, chance, dot, hoop, TURN } from '../../../stage/strokes'
import type { Grade } from '../show/script'
import { css, dimmed, lifted } from './tierLight'

interface Table { ctx: Ctx; x: number; y: number; width: number; height: number; t: number; time: number; light: RGB; inks: readonly string[] }
interface Feast { behind?: (table: Table) => void; before?: (table: Table) => void }

const { sin, cos, round, floor, PI, min } = Math
const CHEST = 34

// Its element winds up around it
const garland: Feast = {
  before: ({ ctx, x, y, t, inks }) => {
    const rise = during(t, 0.35, 1.8)
    if (rise <= 0 || rise >= 1) return
    for (let i = 0; i < 34; i++) {
      const share = rise * 1.5 - i * 0.015
      if (share < 0 || share > 1) continue
      const angle = share * TURN * 2 + (i % 2) * PI
      dot(ctx, x + cos(angle) * (44 - share * 12), y - share * 96 + sin(angle) * 9, i < 8 ? 3 : 2, inks[i % inks.length]!)
    }
  },
}

// Six splinters fly in, close to a star, and it breaks into light
const STAR = { from: 0.5, shut: 1.35, breaks: 2.1, over: 2.9 }
const splinter = (i: number, reach: number): readonly [number, number] => [cos((i / 6) * TURN - PI / 2) * reach, sin((i / 6) * TURN - PI / 2) * reach]
const star: Feast = {
  behind({ ctx, x, y, t, light }) {
    if (t < STAR.from || t > STAR.over) return
    const [cx, cy] = [x, y - CHEST - 6]
    const shut = glide(during(t, STAR.from, STAR.shut))
    const broken = during(t, STAR.breaks, STAR.over)
    drawGlow(ctx, cx, cy, 90, dimmed(light, 0.55), shut * (1 - broken))
    const far = 190 - shut * 120 + broken * 150
    for (let i = 0; i < 6; i++) {
      const tip = splinter(i, far)
      for (const side of [-0.5, 0.5]) {
        const base = splinter(i + side, far * 0.56)
        ctx.globalAlpha = 1 - broken
        bar(ctx, [cx + base[0], cy + base[1]], [cx + tip[0], cy + tip[1]], side < 0 ? css(lifted(light, 0.55)) : css(light), 3)
      }
    }
    ctx.globalAlpha = 1
    const flash = during(t, STAR.shut - 0.06, STAR.shut + 0.3)
    if (flash > 0 && flash < 1) for (const lag of [0, 0.2]) hoop({ ctx }, cx, cy, (flash + lag) * 110, '#fff6d0', { flat: 1, size: 2, alpha: 1 - flash })
  },
}

// Flowers over the water, one for each bell
const FLOWERS = [{ at: 0.9, x: -92, y: -134, size: 1 }, { at: 1.4, x: 88, y: -152, size: 1.1 }, { at: 1.75, x: -30, y: -176, size: 1.25 }, { at: 2.2, x: 130, y: -108, size: 0.9 }, { at: 2.5, x: -140, y: -170, size: 1.15 }] as const
const FIRE = [['#ffffff', '#ffb3a0', '#f0705c'], ['#ffffff', '#ffe08a', '#f0a03c'], ['#ffffff', '#ffc2e0', '#d65a9a']] as const
const flowers: Feast = {
  behind({ ctx, x, y, t, width }) {
    const room = min(1, width / 400)
    FLOWERS.forEach(({ at, x: fx, y: fy, size }, i) => {
      const [cx, cy] = [x + fx * room, y + fy]
      const climbs = during(t, at - 0.5, at)
      if (climbs > 0 && climbs < 1) for (let k = 0; k < 5; k++) dot(ctx, cx + sin(climbs * 9) * 2, y - 30 + (cy - y + 30) * (climbs - k * 0.03), k ? 1 : 2, '#ffe9a0')
      const age = t - at
      if (age < 0 || age > 1.7) return
      const open = 1 - Math.exp(-age * 4.5)
      drawGlow(ctx, cx, cy, 70, [150, 60, 48], clamp(1 - age * 1.8))
      for (let ring = 0; ring < 3; ring++) {
        const petals = 10 + ring * 5
        for (let k = 0; k < petals; k++) {
          if (age > 0.9 + chance(k, ring + i) * 0.8) continue
          const angle = (k / petals) * TURN + ring * 0.3
          const reach = open * (16 + ring * 15) * size
          dot(ctx, cx + cos(angle) * reach, cy + sin(angle) * reach + age * age * 16, age < 0.35 ? 3 : 2, FIRE[i % FIRE.length]![min(2, floor(age * 2.4) + (ring === 2 ? 1 : 0))]!)
        }
      }
    })
  },
}

// A pillar of the oldest light, and the carving unrolls in the sky
const PILLAR = { from: 0.8, full: 1.6, fades: 3.9, over: 4.8 }
const pillar: Feast = {
  behind({ ctx, x, y, t, time, light, height }) {
    if (t < PILLAR.from || t > PILLAR.over) return
    const power = glide(during(t, PILLAR.from, PILLAR.full)) * (1 - during(t, PILLAR.fades, PILLAR.over))
    const wide = round(4 + power * 30)
    for (const [share, alpha] of [[1.7, 0.16], [1.25, 0.24], [0.8, 0.34]] as const) {
      ctx.globalAlpha = alpha * power
      ctx.fillStyle = css(light)
      ctx.fillRect(round(x - wide * share), 0, round(wide * share) * 2, round(min(height, y)))
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 46; i++) {
      const age = (time * (0.4 + chance(i, 2) * 0.5) + chance(i, 3)) % 1
      if (chance(i, 4) < power) dot(ctx, x + (chance(i, 5) - 0.5) * wide * 3, y - age * y, 1 + (i % 3 === 0 ? 1 : 0), i % 2 ? '#ffffff' : css(lifted(light, 0.4)))
    }
    const unroll = during(t, PILLAR.full - 0.2, PILLAR.full + 1.2)
    const [cx, cy] = [x, y - 74]
    for (let i = 0; i < 210 * unroll; i++) {
      const share = i / 210
      const angle = share * TURN * 2.75 - time * 0.4
      const reach = 8 + share * 78
      ctx.globalAlpha = power
      dot(ctx, cx + cos(angle) * reach, cy + sin(angle) * reach, share > 0.75 ? 3 : 2, i % 11 === floor(time * 12) % 11 ? '#ffffff' : css(lifted(light, 0.25)))
    }
    ctx.globalAlpha = 1
  },
  before({ ctx, x, y, t, light }) {
    for (const from of [PILLAR.full, PILLAR.full + 0.35, PILLAR.full + 0.7, PILLAR.full + 1.05]) {
      const share = during(t, from, from + 1.4)
      if (share > 0 && share < 1) hoop({ ctx }, x, y + 8, share * 260, css(lifted(light, 0.5)), { size: share < 0.4 ? 2 : 1, alpha: 1 - share })
    }
  },
}

const FEASTS: Partial<Record<Grade, Feast>> = { 3: garland, 4: star, 5: flowers, 6: pillar }

// A new friend is celebrated as rarely as it comes
export const feastOf = (grade: Grade) => FEASTS[grade]
export const inksOf = (element: Element) => LOOKS[element].waves.inks
