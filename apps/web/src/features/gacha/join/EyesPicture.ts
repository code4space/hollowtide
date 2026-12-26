import { chance, clamp, during, glide } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { dot, hoop, shockwave, TURN } from '../../../stage/strokes'
import { drawAurora, drawMirror, drawNight } from '../scene/Night'
import { css, dimmed, lifted, tierLight } from '../scene/tierLight'
import { EYES, PULLS } from './joinScript'
import { airOf, fill, paintGuest, type Instant, type Picture } from './picture'
import { gazeOf } from './shape'

// How close you are, one cut for every beat of the heart
const SIZES = [7, 5, 3, 2, 1] as const
const LID = 0.05
// Seconds in which the water runs off again
const EBBS = 1.1
const CARVING = 190

// Tier 8: nothing at all. Then something looks back
export function eyesPicture({ guest, view, booth }: Pick<Instant, 'guest' | 'view' | 'booth'>): Picture {
  const { width, height } = view
  const { x, y } = booth
  const horizon = y + 6
  const { halo, waves: { inks, reach } } = LOOKS[guest.elements[0]!]
  const light = lifted(tierLight(guest.tier), 0.25)
  let gaze: ReturnType<typeof gazeOf> | null = null
  // Where the picture has its middle while there is nothing else
  const middle = y - booth.height * 0.3

  const sizeAt = (told: number) => SIZES[PULLS.filter((at) => told >= at).length]!

  const dark = (at: Instant) => {
    const { ctx, told, body, time } = at
    fill(at, '#020308')
    if (told < EYES.open) return
    const { x: ex, y: ey, high } = gaze!
    const size = sizeAt(told)
    const [far, near] = [y, middle - ey * size]
    // The closer you are, the more its eyes are the whole world
    const foot = far + (near - far) * ((size - 1) / (SIZES[0] - 1)) ** 0.5
    ctx.save()
    ctx.translate(Math.round(x - ex * size * ((size - 1) / SIZES[0])), Math.round(foot))
    ctx.scale(size, size)
    if (size < SIZES[0]) {
      ctx.globalAlpha = clamp(1.15 - size * 0.12)
      body.draw(ctx, 0, 0, { dark: 1 })
      ctx.globalAlpha = 1
    }
    // Lids: first a slit, then the look, once a blink
    const blink = Math.min(1, Math.abs(told - EYES.blink) / 0.022)
    const open = Math.min(glide(during(told, EYES.open, EYES.open + LID)), size === SIZES[0] ? blink : 1)
    ctx.beginPath()
    ctx.rect(-60, ey - (high / 2 + 1) * open, 120, (high + 2) * open)
    ctx.clip()
    body.drawEyes(ctx, 0, 0)
    ctx.restore()
    drawGlow(ctx, x, Math.round(foot + ey * size), Math.round(26 + size * 9), dimmed(halo, 0.5), open * (0.5 + Math.sin(time * 2.4) * 0.12))
  }

  // The oldest drawing there is, unrolled over the whole sky
  const carving = ({ ctx, after, time }: Instant) => {
    const [cx, cy] = [x, y - 52]
    const unroll = glide(during(after, 0.25, 2))
    for (let i = 0; i < CARVING * unroll; i++) {
      const share = i / CARVING
      const angle = share * TURN * 2.6 - time * 0.12
      const wide = 16 + share * Math.min(92, booth.width * 0.62)
      const lit = i % 13 === Math.floor(time * 9) % 13
      ctx.globalAlpha = 0.4 + share * 0.45
      dot(ctx, cx + Math.cos(angle) * wide, cy + Math.sin(angle) * wide * 0.72, share > 0.7 ? 3 : 2, lit ? '#ffffff' : css(light))
    }
    ctx.globalAlpha = 1
  }

  const world = (at: Instant) => {
    const { ctx, time, after, glade } = at
    fill(at, '#070b20')
    drawNight(ctx, glade, { width, horizon, time, power: 1 })
    drawAurora(ctx, { width, horizon, time, power: glide(during(after, 0, 1.6)) })
    carving(at)
    const air = airOf(at, 0, 0, 1)
    shockwave(air, inks, reach * 1.7, 'back')
    drawGlow(ctx, x, y - 40, 74, dimmed(halo, 0.55), 0.8)
    paintGuest(at)
    shockwave(air, inks, reach * 1.7, 'front')
    LOOKS[guest.elements[0]!].before({ ...air, bare: true, plenty: 0.8 })
    drawMirror(ctx, at.glass, view, horizon + 1, 1, time)
    for (let i = 0; i < 3; i++) {
      const share = (time * 0.32 + i / 3) % 1
      hoop({ ctx }, x, y + 3, 26 + share * 120, css(light), { flat: 0.2, alpha: (1 - share) * 0.6 })
    }
  }

  // A wall of water. Rises behind it, falls over everything, and leaves the colours behind
  const wave = ({ ctx, t, after, time, script }: Instant) => {
    const rise = glide(during(t, script.reveal - 1.3, script.reveal))
    const fall = glide(clamp(after / EBBS))
    if (rise <= 0 || fall >= 1) return
    const from = height + 14
    const top = after < 0 ? from - rise * (from + 24) : -24 + fall * (from + 24)
    for (let px = 0; px < width; px += 2) {
      const crest = Math.round(top + Math.sin(px * 0.045 + time * 3.4) * 7 + Math.sin(px * 0.13 - time * 5) * 3)
      for (const [ink, down, rows] of [['#0b2352', 0, height], ['#123a78', 0, 58], ['#1f66ac', 0, 27], ['#58b8e6', 0, 11], ['#dffcff', 0, 5], ['#ffffff', -2, 3]] as const) {
        ctx.fillStyle = ink
        ctx.fillRect(px, crest + down, 2, rows)
      }
      if (chance(px, Math.floor(time * 14)) > 0.72) dot(ctx, px, crest - 3 - chance(px, 9) * 12, 2, '#ffffff')
    }
  }

  return {
    draw(at) {
      gaze ??= gazeOf(at.body)
      if (at.after < 0) dark(at)
      else world(at)
      wave(at)
    },
    happen({ motes, after }, passed, dt) {
      if (passed(0.5)) motes.burst(x, y - 30, 60, [...inks, '#ffffff'], { force: 150, life: 1.7, pull: 90, up: 0.8, size: 2 })
      if (after > 0.8 && motes.random() < dt * 16) motes.add({ x: x + (motes.random() - 0.5) * booth.width * 1.3, y: horizon + 4, vx: 0, vy: -14 - motes.random() * 20, life: 3.4, size: 1, color: motes.random() < 0.5 ? '#ffffff' : css(light), sway: 7 })
    },
  }
}
