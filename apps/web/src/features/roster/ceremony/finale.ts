import { css, type Rgb } from '../../diorama/canvas'
import { drawHalo } from '../../diorama/light'
import { bar, chance, dot, hoop, stream, TURN, type Air } from '../../../stage/strokes'
import { BEATS, during, ease, type Moment } from './timeline'

// The one thing nobody forgets about a last form
export interface Finale {
  body?: (moment: Moment) => Partial<Moment>
  behind?: (air: Air) => void
  before?: (air: Air) => void
  // Seconds after the landing that calm eyes are shown
  still: number
}

const WHITE = '#ffffff'

/* Bread: it rises slowly, three scores glow in the crust, and it steams */
const CRUST: Rgb = [255, 158, 62]
const RISEN = 0.95
const SCORES = [-1, 0, 1] as const

// Wide in the middle, thin at both ends, like the cut of a knife
function drawScore({ ctx, x, y, tall, half }: Air, place: number, open: number, glow: number) {
  const [long, middle] = [(tall * 0.62 + 18) * open, x + place * (half * 0.9 + 12)]
  for (let row = -long; row <= long; row++) {
    const thick = Math.sqrt(1 - (row / (long + 1)) ** 2) * 6 * open
    const [px, py] = [Math.round(middle - row * 0.42), Math.round(y - tall * 0.62 + row)]
    for (const [size, ink] of [[thick, '#c4501c'], [thick * 0.66, '#ff9a3c'], [thick * 0.3, '#fff0b4']] as const) {
      ctx.globalAlpha = glow
      ctx.fillStyle = ink
      ctx.fillRect(Math.round(px - size), py, Math.max(1, Math.round(size * 2)), 1)
    }
  }
  ctx.globalAlpha = 1
}
const PUFFS = ['#fff8ea', '#f2dfc8']
const breadnought: Finale = {
  still: 0.9,
  body: ({ after }) => {
    if (after < 0 || after > RISEN) return {}
    const risen = ease(after / RISEN)
    const wobble = Math.sin(after * 13) * 0.03 * (1 - risen)
    return { wide: 1.26 - 0.26 * risen - wobble, tall: 0.5 + 0.5 * risen + wobble }
  },
  behind(air) {
    const { x, y, tall, moment: { t, after } } = air
    const open = after < 0 ? ease(during(t, BEATS.hold - 0.5, BEATS.fall)) : 1
    const glow = after < 0 ? open : Math.max(0, 1 - during(after, 1.3, 2.6))
    drawHalo(air.ctx, x, y - tall * 0.5, 128, CRUST, glow * 0.6)
    if (glow > 0.02) for (const place of SCORES) drawScore(air, place, open, glow)
  },
  before(air) {
    const { ctx, x, y, half, tall, moment: { after } } = air
    if (after < 0) return
    stream(air, { count: 26, salt: 71, pace: 0.55, strength: Math.max(0, 1 - during(after, 1.6, 3.4)) }, ({ age, luck }) => {
      const size = Math.round(2 + Math.sin(age * Math.PI) * 5)
      ctx.globalAlpha = Math.sin(age * Math.PI) * 0.75
      dot(ctx, x + (luck(0) - 0.5) * half * 2.2 + Math.sin(age * 7 + luck(1) * TURN) * 5, y - tall * 0.55 - age * 74, size, PUFFS[Math.round(luck(2))]!)
      ctx.globalAlpha = 1
    })
  },
}

/* Telescope: a chart lights up star by star, a neck of light reaches it, the lens opens */
const CHART = [[-62, -58], [-44, -86], [-22, -70], [-6, -104], [16, -88], [34, -116], [52, -84], [68, -60]] as const
const COLD: Rgb = [120, 178, 255]
const LENS = 0.7

function drawStar({ ctx }: Air, x: number, y: number, bright: number) {
  const reach = Math.round(1 + bright * 3)
  bar(ctx, [x - reach, y], [x + reach, y], '#bcd8ff')
  bar(ctx, [x, y - reach], [x, y + reach], '#bcd8ff')
  dot(ctx, x, y, 2, WHITE)
}
function drawChart(air: Air) {
  const { ctx, width, x, y, moment: { t, after } } = air
  const lit = during(t, BEATS.swap, BEATS.hold) * CHART.length
  const shown = after < 0 ? 1 : 1 - during(after, 2.2, 3.2)
  if (lit <= 0 || shown <= 0) return
  const [narrow, low] = [Math.min(1, (width / 2 - 6) / 70), Math.min(1, (y - 8) / 118)]
  const at = CHART.map(([sx, sy]) => [Math.round(x + sx * narrow), Math.round(y + sy * low)] as const)
  at.forEach((star, index) => {
    if (index + 1 > lit) return
    ctx.globalAlpha = shown * 0.8
    if (index) bar(ctx, at[index - 1]!, star, '#8fb6f2')
    ctx.globalAlpha = shown
    drawStar(air, ...star, Math.max(0.25, 1 - (lit - index - 1) * 1.4))
    ctx.globalAlpha = 1
  })
}
const telescopard: Finale = {
  still: 0.34,
  before(air) {
    const { ctx, width, x, y, tall, moment: { t, after, lift } } = air
    drawChart(air)
    const reach = ease(during(t, BEATS.hold - 0.35, BEATS.fall))
    const fade = after < 0 ? 1 : Math.max(0, 1 - after / 0.5)
    // The neck runs out like a telescope, joint by joint
    if (reach > 0 && fade > 0) for (let joint = 0; joint < 5; joint++) {
      const out = Math.min(1, Math.max(0, reach * 5 - joint))
      if (out <= 0) continue
      const [wide, foot] = [Math.round((11 - joint * 1.6) * fade), y - lift - tall * 0.7 - joint * 22]
      ctx.globalAlpha = 0.85 * fade
      ctx.fillStyle = '#8fbcff'
      ctx.fillRect(x - wide, Math.round(foot - 22 * out), wide * 2, Math.round(22 * out))
      ctx.fillStyle = WHITE
      ctx.fillRect(x - wide + 3, Math.round(foot - 22 * out), Math.max(1, wide * 2 - 6), Math.round(22 * out))
      ctx.fillStyle = '#ffd98a'
      ctx.fillRect(x - wide - 1, Math.round(foot - 22 * out), wide * 2 + 2, 2)
      ctx.globalAlpha = 1
    }
    if (after < 0 || after > LENS) return
    const [open, dim] = [1 - (1 - after / LENS) ** 3, 1 - after / LENS]
    const middle = y - tall * 0.72
    drawHalo(ctx, x, middle, 128, COLD, dim)
    for (const [ring, ink] of [[1, WHITE], [0.8, '#9cc6ff'], [0.52, '#ffd98a']] as const) hoop(air, x, middle, 12 + open * 78 * ring, ink, { flat: 1, size: dim > 0.5 ? 3 : 2, alpha: dim * 1.3 })
    ctx.globalAlpha = dim
    ctx.fillStyle = WHITE
    ctx.fillRect(0, Math.round(middle) - 1, width, dim > 0.6 ? 4 : 2)
    ctx.fillRect(Math.round(x) - 1, Math.round(middle - 90 * dim), 2, Math.round(180 * dim))
    ctx.globalAlpha = 1
  },
}

/* Night: everything goes out but the lamps it swallowed, then somebody pulls the string */
const NIGHT: Rgb = [8, 6, 26]
const STRING = { from: 0.12, to: 1.15 }
const LAMPS = 30
const FOLDS = 34

// Night everywhere but in a round opening
function drawAround({ ctx, width, height }: Air, x: number, y: number, hole: number) {
  ctx.fillStyle = css(NIGHT)
  for (let row = 0; row < height; row++) {
    const half = hole > Math.abs(row - y) ? Math.round(Math.sqrt(hole ** 2 - (row - y) ** 2)) : 0
    if (!half) ctx.fillRect(0, row, width, 1)
    else {
      ctx.fillRect(0, row, Math.max(0, x - half), 1)
      ctx.fillRect(x + half, row, Math.max(0, width - x - half), 1)
    }
  }
}
// Cloth gathered on a golden string
function drawMouth({ ctx }: Air, x: number, y: number, hole: number) {
  const wide = Math.ceil((TURN * hole) / FOLDS) + 1
  for (let fold = 0; fold < FOLDS; fold++) {
    const angle = (fold / FOLDS) * TURN
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    bar(ctx, [x + cos * (hole + 3), y + sin * (hole + 3)], [x + cos * (hole + 10 + (fold % 2) * 4), y + sin * (hole + 10 + (fold % 2) * 4)], fold % 2 ? '#40358a' : '#2a2164', Math.min(14, wide))
  }
  hoop({ ctx }, x, y, hole, '#8a5a1e', { flat: 1, size: 4 })
  hoop({ ctx }, x, y, hole, '#ffc75a', { flat: 1, size: 2 })
}
function drawSwallowed({ ctx, x, y, tall, width, height, moment: { t } }: Air, share: number, drawn: number) {
  for (let lamp = 0; lamp < LAMPS; lamp++) {
    if (lamp / LAMPS > share) continue
    const angle = chance(lamp, 81) * TURN + t * (0.35 + chance(lamp, 82) * 0.4) + drawn * 2.4
    const far = (0.2 + chance(lamp, 83) * 0.8) * (1 - drawn * 0.92)
    const [px, py] = [x + Math.cos(angle) * far * width * 0.52, y - tall * 0.5 + Math.sin(angle) * far * height * 0.4]
    drawHalo(ctx, px, py, 9, [255, 196, 96], 0.55 + Math.sin(t * 5 + lamp) * 0.2)
    dot(ctx, px, py, lamp % 4 ? 1 : 2, '#fff2c4')
  }
}
const nyumbra: Finale = {
  still: 0.62,
  before(air) {
    const { ctx, width, height, y, tall, moment: { t, after } } = air
    const x = Math.round(air.x)
    const dark = ease(during(t, BEATS.swap + 0.7, BEATS.hold + 0.1))
    if (dark <= 0) return
    if (after < STRING.from) {
      ctx.fillStyle = css(NIGHT, dark)
      ctx.fillRect(0, 0, width, height)
      return drawSwallowed(air, dark, ease(during(t, BEATS.fall, BEATS.land + STRING.from)))
    }
    const pull = during(after, STRING.from, STRING.to)
    if (pull >= 1) return
    const hole = ease(pull) * Math.hypot(width, height) * 0.6
    const middle = Math.round(y - tall * 0.5)
    drawAround(air, x, middle, hole)
    if (hole > 3) drawMouth(air, x, middle, hole)
  },
}

const FINALES: Record<string, Finale> = { breadnought, telescopard, nyumbra }
export const finaleOf = (sprite: string): Finale | null => FINALES[sprite] ?? null
