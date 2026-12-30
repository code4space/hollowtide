import { bayer, chance, clamp, during, glide, makeSheet, pack, paintPixels, rgbOf, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { bar, dot, shockwave } from '../../../stage/strokes'
import { drawMirror } from '../scene/Night'
import { css, dimmed, lifted } from '../scene/tierLight'
import { STAR_COUNT, starAt, STARS } from './joinScript'
import { airOf, fill, mix, paintFlash, paintGuest, type Instant, type Picture } from './picture'
import { gazeOf, outlineOf } from './shape'

const [HIGH, LOW, MIST] = ['#080a24', '#2a2f6e', '#5a3f8c'].map(rgbOf) as [ReturnType<typeof rgbOf>, ReturnType<typeof rgbOf>, ReturnType<typeof rgbOf>]
const COUNT = 150
const FALLS = 0.05
// Where the picture hangs before it comes down, and how large it stays behind
const HANGS = 26
const GROWS = 1.75
const LARGEST = 1.7
// It looks at you before it comes
const LOOKS_AT = [0.77, 0.9] as const
const DUST = 110

// Tier 6: stars come down one after the other and draw somebody into the night. Then it steps out
export function starPicture({ guest, view, booth }: Pick<Instant, 'guest' | 'view' | 'booth'>): Picture {
  const { x, y } = booth
  const { width, height } = view
  const horizon = y + 7
  const sky = makeSheet(width, height)
  paintPixels(sky, (px, py) => {
    const deep = Math.floor(clamp(py / horizon) ** 1.6 * 7 + bayer(px, py) * 0.9) / 7
    // The long pale band of the night
    const band = Math.abs(py - (horizon * 0.62 - (px - x) * 0.42)) / 46
    const mist = Math.floor(clamp(1 - band + Math.sin(px * 0.09) * 0.12 + Math.sin(py * 0.13 + px * 0.04) * 0.14) * 4 + bayer(px, py) * 0.8) / 4
    return pack(mix(mix(HIGH, LOW, Math.min(1, deep)), MIST, Math.min(1, mist) * 0.5).map(Math.round) as unknown as typeof HIGH)
  })
  const { halo, waves: { inks, reach } } = LOOKS[guest.elements[0]!]
  const line = css(lifted(halo, 0.45))
  let drawing: ReturnType<typeof outlineOf> | null = null
  let eyes: ReturnType<typeof gazeOf> | null = null

  // As large as the sky allows, small enough for a body when it comes, and large again behind it
  const sizeOf = ({ told, after, body }: Instant) => {
    const { width: across, height: high } = booth
    const large = clamp(Math.min((across * 0.92) / (body.half * 2), (high * 0.78 - HANGS - 8) / body.tall), 1, LARGEST)
    return after < 0 ? large + (1 - large) * glide(during(told, STARS.filled, 1)) : 1 + (GROWS - 1) * glide(clamp(after / 1.4))
  }

  // From the feet of the picture in the sky
  const place = (at: Instant, [px, py]: Spot): Spot => {
    const share = glide(clamp(at.after / 1.4))
    const size = sizeOf(at)
    return [at.x + px * size, at.y - HANGS + py * size + 12 * share]
  }

  const figure = (at: Instant) => {
    const { ctx, told, after, time } = at
    const { edge, inside } = drawing!
    const spots = edge.map((spot) => place(at, spot))
    const landed = spots.map((_, i) => told >= starAt(i, STAR_COUNT))
    const kept = after < 0 ? 1 : 0.62
    // A thread from star to star, the last one closes it
    spots.forEach((spot, i) => {
      const next = (i + 1) % spots.length
      const from = next ? starAt(next, STAR_COUNT) : STARS.to
      const share = during(told, from, from + 0.045)
      if (share <= 0) return
      const end = spots[next]!
      ctx.globalAlpha = kept * (0.55 + Math.sin(time * 3 + i) * 0.2)
      bar(ctx, spot, [spot[0] + (end[0] - spot[0]) * share, spot[1] + (end[1] - spot[1]) * share], line)
      ctx.globalAlpha = 1
    })
    // The night inside of it fills with small ones
    const filled = during(told, STARS.lines, STARS.filled)
    inside.forEach((spot, i) => {
      if (chance(i, 5) > filled) return
      const beat = 0.5 + Math.sin(time * (2 + chance(i, 6) * 3) + i) * 0.5
      ctx.globalAlpha = kept * (0.35 + beat * 0.65)
      dot(ctx, ...place(at, spot), 1, i % 3 ? '#e6efff' : line)
    })
    ctx.globalAlpha = 1
    spots.forEach(([px, py], i) => {
      if (!landed[i]) return
      const since = told - starAt(i, STAR_COUNT)
      const flare = clamp(1 - since / 0.05)
      drawGlow(ctx, px, py, 13, dimmed(halo, 0.7), kept * (0.6 + flare * 0.4))
      const arm = 2 + Math.round(flare * 7 + Math.sin(time * 2.4 + i * 1.7) * 0.8)
      ctx.globalAlpha = kept
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) bar(ctx, [px - dx * arm, py - dy * arm], [px + dx * arm, py + dy * arm], line)
      ctx.globalAlpha = 1
      dot(ctx, px, py, 3, '#ffffff')
    })
  }

  // Somebody is in there
  const gaze = (at: Instant) => {
    const { ctx, told } = at
    const open = during(told, LOOKS_AT[0], LOOKS_AT[0] + 0.03) * (1 - during(told, LOOKS_AT[1], LOOKS_AT[1] + 0.03))
    const blink = Math.min(1, Math.abs(told - 0.84) / 0.012)
    if (open <= 0) return
    const { x: ex, y: ey, wide } = eyes!
    for (const side of [-1, 1]) {
      const [px, py] = place(at, [ex + side * Math.max(4, wide * 0.32), ey])
      drawGlow(ctx, px, py, 16, dimmed(halo, 0.9), open * blink)
      const [across, high] = [2, Math.round(4 * open * blink)]
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(px - across, py - high, across * 2 + 1, high * 2 + 1)
    }
  }

  // On their way down, always from the upper right
  const falling = (at: Instant) => {
    const { ctx, told } = at
    drawing!.edge.forEach((spot, i) => {
      const share = during(told, starAt(i, STAR_COUNT) - FALLS, starAt(i, STAR_COUNT))
      if (share <= 0 || share >= 1) return
      const [px, py] = place(at, spot)
      const far = (1 - share) * 150
      for (let k = 0; k < 12; k++) {
        ctx.globalAlpha = 1 - k / 12
        dot(ctx, px + (far + k * 4) * 0.8, py - (far + k * 4) * 0.7, k < 3 ? 2 : 1, k < 5 ? '#ffffff' : line)
      }
      ctx.globalAlpha = 1
    })
  }

  // Now and then one that belongs to nobody
  const comet = ({ ctx, after, time }: Instant) => {
    if (after < 1.5) return
    const run = time * 0.42
    const [share, number] = [run % 1, Math.floor(run)]
    if (share > 0.3) return
    const [px, py] = [chance(number, 1) * width * 1.2 - share * 420, chance(number, 2) * horizon * 0.5 + share * 200]
    for (let k = 0; k < 14; k++) {
      ctx.globalAlpha = (1 - k / 14) * (1 - share / 0.3)
      dot(ctx, px + k * 3, py - k * 1.4, k < 2 ? 2 : 1, '#e6efff')
    }
    ctx.globalAlpha = 1
  }

  return {
    draw(at) {
      const { ctx, time, after, told, body, motes } = at
      drawing ??= outlineOf(body, STAR_COUNT, DUST, motes.random)
      eyes ??= gazeOf(body)
      const landed = after >= 0
      ctx.drawImage(sky.canvas, 0, 0)
      for (let i = 0; i < COUNT; i++) {
        const beat = 0.55 + Math.sin(time * (0.6 + chance(i, 4) * 1.6) + i * 2.4) * 0.45
        ctx.globalAlpha = beat * (landed ? 1 : 0.75)
        dot(ctx, chance(i, 1) * width, chance(i, 2) * (horizon - 4), i % 19 ? 1 : 2, i % 6 ? '#dfe8ff' : '#ffe9c0')
      }
      ctx.globalAlpha = 1
      comet(at)
      figure(at)
      gaze(at)
      falling(at)
      if (!landed) {
        // The picture draws a deep breath
        const swell = during(told, STARS.filled, 1)
        if (swell > 0) body.draw(ctx, at.x, at.y - HANGS, { dark: 1, lit: { ink: css(lifted(halo, 0.8)), share: swell } })
        drawGlow(ctx, at.x, at.y - HANGS - body.tall / 2, 72, dimmed(halo, 0.8), swell)
      }
      const air = airOf(at, 0, 0, 0.8)
      shockwave(air, inks, reach * 1.3, 'back')
      if (landed) {
        const down = clamp(after / 0.42)
        paintGuest(at, { lift: HANGS * (1 - down * down) + Math.sin(down * Math.PI) * 14, lit: { ink: '#ffffff', share: 1 - during(after, 0.05, 0.5) } })
      }
      shockwave(air, inks, reach * 1.3, 'front')
      if (landed) LOOKS[guest.elements[0]!].before({ ...air, bare: true, plenty: 0.5 })
      drawMirror(ctx, at.glass, view, horizon, 1, time)
      paintFlash(at, '#f2f4ff', 0.3)
      if (!landed && told < 0.08) fill(at, '#04040c', 1 - told / 0.08)
    },
    happen({ motes, after }, passed, dt) {
      if (passed(0)) motes.burst(x, y - HANGS - 30, 70, ['#ffffff', line, '#ffe9c0'], { force: 150, life: 1.6, pull: 60, up: 0.4, size: 2 })
      if (after > 0.4 && motes.random() < dt * 9) motes.add({ x: motes.random() * width, y: motes.random() * horizon * 0.6, vx: -6, vy: 12 + motes.random() * 10, life: 3, size: 1, color: motes.random() < 0.5 ? '#ffffff' : line, sway: 4 })
    },
  }
}
