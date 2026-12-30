import type { Point } from '../../elements'
import { dome, geyser } from '../../parts'
import { F } from '../../../../../life/frames'
import type { Brush } from '../brush'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, smoke } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { above, bubble, scribble, stepped, wobble } from './arrival-pieces'
import { amid, fire, inside, puffs } from './land-kit'
import { blob, flame } from './night-pieces'

// Out of the Oven: we are the ones waiting for supper
const IRON = ['#2b2a3f', '#4b4a68', '#14111f'] as const
const PANEL = 42
const SQUELCHES = [0.1, 0.3, 0.48, 0.63, 0.76]
const SUPPER = [0.72, 0.84, 0.98]
const SLICE = 1.6
const BAKED = 0.85
const HEATS = ['#8a2a1e', '#ff7a2a', '#ffc04a', '#fff3c4']
// Below the dark bar of the cinema
const DIALS = 27
// The front of the oven, as big as the stage. Open 1 lies on the floor before us
function ovenFront(b: Brush, open: number, heat: number, t: number, slim: boolean) {
  const { width: w, height: h } = b
  const [post, lintel] = [slim ? 9 / w : 20 / w, 22]
  const [top, out] = [mix(PANEL, h + 14, open), open * w * 0.16]
  const at = (u: number, v: number): Point => ({ x: mix(mix(-out, w + out, u), u * w, v), y: mix(top, Math.max(h, top + 14), v) })
  const [v0, v1] = [lintel / (h - PANEL), 1 - 9 / (h - PANEL)]
  const pane = [at(post, v0), at(1 - post, v0), at(1 - post, v1), at(post, v1)]
  if (open < 0.98) {
    b.poly(pane, '#ff9a3c', 0.1 + heat * 0.08)
    for (const [u, wide] of [[0.12, 0.07], [0.22, 0.02], [0.74, 0.05]] as const) b.poly([at(u + 0.12, v0), at(u + 0.12 + wide, v0), at(u + wide, v1), at(u, v1)], '#fff6cf', 0.12)
    b.poly([at(0, 0), at(1, 0), at(1, v0), at(0, v0)], IRON[0])
    b.poly([at(0, v1), at(1, v1), at(1, 1), at(0, 1)], IRON[0])
    b.poly([at(0, 0), at(post, 0), at(post, 1), at(0, 1)], IRON[0])
    b.poly([at(1 - post, 0), at(1, 0), at(1, 1), at(1 - post, 1)], IRON[0])
    b.stroke([...pane, pane[0]!], IRON[2], 4)
    b.stroke([...pane, pane[0]!], heat > 0.6 ? '#ffb45a' : '#a8703a', 2)
    b.stroke([at(0, 0), at(1, 0)], IRON[1], 2)
    const bar = at(0.5, v0 * 0.44)
    b.thing('ovenHandle', { ...bar, wide: slim ? 0.7 : 1.5 })
  }
  b.rect(0, 0, w, PANEL, IRON[0])
  b.rect(0, 0, w, 2, IRON[1])
  b.rect(0, PANEL - 2, w, 2, IRON[2])
  for (const u of slim ? [0.14, 0.86] : [0.1, 0.2, 0.3, 0.7, 0.8, 0.9]) b.thing('ovenKnob', { x: u * w, y: DIALS, turn: heat * (u < 0.5 ? 0.6 : -0.4) })
  b.thing('ovenGauge', { x: w / 2, y: DIALS + 1 })
  const angle = Math.PI * (1.2 - Math.min(1.5, heat * 1.4 + Math.sin(t * 40) * 0.02))
  b.stroke([{ x: w / 2, y: DIALS + 1 }, { x: w / 2 + Math.cos(angle) * 13, y: DIALS + 1 - Math.sin(angle) * 13 }], '#c9434a', 3, 1)
}
// Grate and glow, behind the bread
function ovenInside(b: Brush, s: Kit, k: number, t: number) {
  b.wash('#2a0d10', 0.74 * k)
  range(4).forEach((i) => b.rect(0, s.height * (0.52 + i * 0.12), s.width, s.height, '#ff5a1a', 0.09 * k))
  const floor = Math.max(s.teamMid.feet, s.foeMid.feet) + 8
  for (const [y, i] of [[floor + 12, 0], [floor - 96, 1]] as const) range(Math.ceil(s.width / 26) + 1).forEach((n) => {
    const hot = 0.6 + 0.4 * Math.sin(t * 6 + n + i)
    b.rect(n * 26 - 4, y, 22, 5, '#c4321a', k)
    b.rect(n * 26 - 3, y + 1, 20, 3, hot > 0.6 ? '#ffb45a' : '#ff7a2a', k)
    b.glow(n * 26 + 8, y, 20, '#ff5a1a', 0.16 * k * hot)
  })
  b.rect(0, floor - 2, s.width, 2, '#8a86a8', k)
  range(Math.ceil(s.width / 12)).forEach((n) => b.rect(n * 12, floor - 5, 2, 12, '#5d5a7c', k))
}
function risen(s: Kit) {
  // More bread than window
  const full = Math.min(((s.height - PANEL - 30) * 1.26) / s.me.h, (s.width * 0.94) / s.me.w)
  return { full, x: s.width / 2, feet: s.height - (s.wide ? 7 : 46) + s.me.h * full * 0.1 }
}

const outOfTheOven = scene({
  rise: 850, strike: 150, lead: 50, move: 'gone', dark: 0.2, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const { full, x, feet } = risen(s)
    s.paint(0, 0.2, (b, k, t) => ovenInside(b, s, k, t), 'floor', 'phase')
    s.echo(0, BAKED, (_, t) => {
      const [k, give] = [stepped(t, SQUELCHES) / SQUELCHES.length, wobble(t, SQUELCHES) * 0.12]
      return { x: mix(s.me.x, x, ease.both(Math.min(1, k * 1.1))), y: mix(s.me.feet, feet, k), size: mix(1, full, k), wide: 1 + give, tall: 1 - give }
    }, { frame: F.asleep, view: 'front', stays: 'phase' })
    // What escapes from a crust
    SQUELCHES.forEach((at, i) => s.paint(at, 0.4, (b, k) => range(3).forEach((n) => b.disc(x + (luck(i * 5 + n) - 0.5) * 120, feet - 60 - k * 40 - luck(n + i) * 40, 5 * (1 - k) + 2, '#fff3c4', 0.5 * (1 - k)))))
    s.paint(0, 0.16, (b, k, t) => ovenFront(b, 1 - ease.out(k), stepped(t, SQUELCHES) / 5, t, !s.wide), 'front', 'phase')
  },
  onStrike: (s) => {
    const { full, x, feet } = risen(s)
    s.shake(0.14, 'big')
    s.flash(0.12, '#ffd84a', 0.5)
    s.paint(0, 0.3, (b, k, t) => ovenInside(b, s, 1 - k, t), 'floor')
    s.echo(0, 0.42, (k, t) => {
      const home = ease.out(span(t, 0.16, 0.36))
      const give = Math.sin(span(t, 0.1, 0.42) * Math.PI * 3) * 0.16 * (1 - k)
      return { x: mix(x, s.me.x, home), y: mix(feet, s.me.feet, home) - Math.sin(home * Math.PI) * 30, size: mix(full, 1, home), wide: 1 + give, tall: 1 - give }
    }, { frame: F.joy, view: 'front', stays: true })
    // The heat gets up and goes for the foes
    s.paint(0.1, 0.62, (b, k) => {
      const goes = ease.out(k)
      const from = { x: s.me.x + s.ahead * 20, y: s.me.y }
      HEATS.forEach((color, layer) => range(11).forEach((i) => {
        const share = (i / 10) * goes
        const spot = between(from, { x: s.foeMid.x, y: s.foeMid.feet - 26 }, share, s.wide ? 16 : 0)
        const spread = s.wide ? 1 : 1 + share * 2.2
        const big = (14 + share * 26 + Math.sin(i * 2 + k * 20) * 4) * (1 - ease.in(span(k, 0.5, 1))) * (1 - layer * 0.22)
        blob(b, { x: spot.x + (luck(i) - 0.5) * 26 * spread, y: spot.y + (luck(i + 9) - 0.5) * 24 }, big, color, { seed: i + Math.floor(k * 9), lumps: 7 })
      }))
    }, 'back')
    s.paint(0, 0.16, (b, k, t) => ovenFront(b, ease.in(k), 1, t, !s.wide), 'front')
    s.paint(0.16, 0.24, (b, k) => { b.ctx.save(); b.ctx.translate(0, -Math.round(ease.in(k) * (PANEL + 24))); ovenFront(b, 1, 1, 0, !s.wide); b.ctx.restore() })
    puffs(s, 0.14, { x: s.width / 2, y: s.height }, { count: 16, wide: s.width * 0.5, size: 20, lasts: 0.5, colors: ['#fff6e6', '#f0d9b8', '#c9a888'] })
    // Supper is something to stand behind
    s.team.forEach((mate, i) => {
      const at = SUPPER[i % 3]! + (i > 2 ? 0.08 : 0)
      const spot = { x: mate.x + s.ahead * (s.wide ? mate.w * 0.4 : 0), feet: mate.feet + 9 }
      s.thing('breadSlice', at - 0.2, 0.2, (k) => ({ x: spot.x, y: spot.feet - 20 - (1 - ease.in(k)) * 150, size: SLICE, frame: 5 - Math.floor(k * 5.9) }))
      s.thing('breadSlice', at, 0.24, (_, t) => { const give = Math.exp(-t * 12) * Math.cos(t * 40) * 0.3; return { x: spot.x, y: spot.feet, foot: true, size: SLICE, wide: 1 + give, tall: 1 - give } }, 'front', true)
      s.paint(at, 0.5, (b, _, t) => range(2).forEach((n) => b.stroke(range(6).map((j) => ({ x: spot.x - 6 + n * 12 + Math.sin(j * 1.2 + t * 6 + n) * 3, y: spot.feet - 44 - j * 4 })), '#fff6e6', 2, 1, 0.7)), 'front', true)
      puffs(s, at, { x: spot.x, y: spot.feet }, { count: 5, wide: 26, size: 6, lasts: 0.3, colors: ['#fff6e6', '#f0d9b8', '#c9a888'] })
    })
  },
  onHit: (s, foe) => {
    fire(s, 0, 0.7, { x: foe.x, y: foe.feet + 3 }, { wide: foe.w * 1.1, tall: foe.h * 1.05 })
    shock(s, 0, foe, { reach: 60, color: '#ffc04a', rings: 1 })
    s.shake(0)
  },
})

// Smoke Break: every colour, and then the match
const SMOG = [['#7a55b8', '#a884e0', '#4d347c'], ['#4a9a6a', '#8fd08a', '#2c6148'], ['#5f86c4', '#a8c8f0', '#3a5688'], ['#d98a3c', '#ffc27a', '#8f5424']] as const
const [SCRATCH, FLARE, CLINK] = [1.16, 1.25, 1.5]
const COUGHS = [0, 0.17, 0.36, 0.48]
const stacksOf = ({ teamMid, wide, ahead, width }: Kit) => {
  const half = Math.min(width / 2 - 14, wide ? teamMid.w * 0.52 : width * 0.42)
  const mid = wide ? Math.max(half + 14, Math.min(width - half - 14, teamMid.x)) : width / 2
  return [[-0.9, 0.96, 0], [0.34, 1.2, 0.36], [-0.3, 1.36, 0.17], [0.94, 0.86, 0.48]].map(([along, size, at], i) => ({ x: mid + along! * half * ahead, size: size!, at: at!, feet: teamMid.feet - 9 + (i % 2) * 4, smog: SMOG[i]! }))
}
// One layer of it, scalloped on top, thin where it is still arriving
function drift(b: Brush, from: number, to: number, top: number, low: number, t: number, [color, light, dark]: readonly [string, string, string], seed: number) {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 3))
  // Round heads, side by side
  const puff = (x: number) => Math.max(...[-1, 0, 1].map((near) => {
    const n = Math.round((x - t * 9) / 15) + near
    const big = 9 + luck(n + seed) * 7
    return Math.sqrt(Math.max(0, big * big - (x - t * 9 - n * 15) ** 2)) + luck(n + seed + 40) * 5
  }))
  const edge = (more: number) => range(steps + 1).map((i) => {
    const [share, x] = [i / steps, mix(from, to, i / steps)]
    const thin = Math.sqrt(Math.max(0, 1 - share ** 7)) * Math.sqrt(Math.min(1, share * Math.abs(to - from) / 40))
    return { x, over: low - (low - top + puff(x)) * thin + more, under: low + puff(x + 70) * 0.5 * thin - more }
  })
  for (const [more, one] of [[0, dark], [2, light], [6, color]] as const) {
    const line = edge(more).filter(({ over, under }) => over < under)
    if (line.length > 1) b.poly([...line.map(({ x, over }) => ({ x, y: over })), ...line.reverse().map(({ x, under }) => ({ x, y: under }))], one)
  }
}

const smokeBreak = scene({
  rise: 800, strike: 150, move: 'stand', dark: 0.5, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    stacksOf(s).forEach(({ x, size, at, feet, smog }, i) => {
      s.paint(at, 0.2, (b, k, t) => above(b, feet, () => {
        const up = ease.back(k)
        b.thing('smokestack', { x: x + Math.sin(t * 50) * Math.exp(-t * 9) * 3, y: feet + (1 - up) * 108 * size, size, foot: true })
      }), 'back', true)
      puffs(s, at + 0.04, { x, y: feet + 2 }, { count: 6, wide: 26, size: 7, lasts: 0.36, layer: 'back' })
      s.shake(at + 0.02)
      // First a cough, then without end
      s.paint(at + 0.14, 1, (b, _, t) => range(9).forEach((n) => {
        const age = t - n * 0.075
        if (age < 0) return
        const spot = { x: x + s.ahead * age * age * 60 + Math.sin(n * 2 + t * 3) * 5, y: feet - 108 * size - age * 84 + 6 }
        blob(b, spot, 7 + age * 30, smog[2], { seed: n + i, lumps: 7 })
        blob(b, { x: spot.x - 1, y: spot.y - 2 }, 5 + age * 26, n % 2 ? smog[0] : smog[1], { seed: n + i, lumps: 7 })
      }), 'back', 'phase')
    })
    COUGHS.slice(0, 2).forEach((at) => smoke(s, at, { x: s.me.x + s.ahead * s.me.w * 0.4, y: s.me.y - 12 }, { count: 6, reach: 16, size: 7, colors: SMOG[0], lasts: 0.4 }))
  },
  onStrike: (s) => {
    const near = s.wide ? s.foeMid.x - s.ahead * (s.foeMid.w / 2 + 34) : s.ahead > 0 ? -8 : s.width + 8
    const far = s.wide ? (s.ahead > 0 ? s.width + 8 : -8) : s.width - near
    const low = s.foeMid.feet + 7
    const comes = (t: number, i: number) => ease.out(span(t, i * 0.05, 0.42 + i * 0.05))
    // Down from the chimneys
    stacksOf(s).forEach(({ x, size, feet, smog }, i) => s.paint(0, 0.6, (b, k) => range(12).forEach((n) => {
      const share = Math.min(1, k * 1.5 - n * 0.045)
      if (share <= 0 || share >= 1) return
      const spot = between({ x, y: feet - 108 * size }, { x: s.foeMid.x + (luck(n + i) - 0.5) * s.foeMid.w, y: low - 26 }, share, 34)
      blob(b, spot, 11 + share * 14, n % 2 ? smog[0] : smog[1], { seed: n, lumps: 7 })
    }), 'back'))
    SMOG.forEach((smog, i) => s.paint(0, 1.6, (b, _, t) => {
      const [k, settles] = [comes(t, i), ease.both(span(t, 0.5, 1.1)) * 8]
      if (k > 0.02) drift(b, near, mix(near, far, k), low - 54 + i * 13 + settles, low + (i > 1 ? 2 : -6), t * (i % 2 ? 1 : -1), smog, i * 17)
    }, i < 2 ? 'back' : 'front', true))
    // Everybody knows what comes next
    const spot = { x: inside(s, amid(s).x, 40), y: s.wide ? s.height * 0.56 : amid(s).feet - 34 }
    const lights = (t: number): Point => { const k = ease.both(span(t, SCRATCH, FLARE)); return { x: spot.x - s.ahead * mix(24, -8, k), y: spot.y + mix(20, 0, k) - Math.sin(k * Math.PI) * 8 } }
    s.paint(0.98, 1, (b, _, t0) => {
      const t = t0 + 0.98
      const up = 1 - ease.out(span(t, 0.98, 1.12))
      const down = ease.in(span(t, FLARE + 0.06, CLINK)) * 90
      if (down < 90) b.thing('matchbox', { x: spot.x, y: spot.y + 34 + up * 90 + down, flip: s.ahead < 0 })
      const { x, y } = lights(t)
      const lit = t >= FLARE
      const tip = { x: x + s.ahead * 13, y: y - 32 + up * 90 }
      if (lit) for (const [far, alpha] of [[64, 0.16], [40, 0.22]] as const) b.glow(tip.x, tip.y, far, '#ff9a3c', alpha)
      b.thing('bigMatch', { x, y: y + up * 90, size: 1.2, turn: s.ahead * 0.06, frame: lit ? 1 : 0 })
      if (lit) flame(b, { x: tip.x, y: tip.y + 9 }, 34 + 22 * Math.exp(-(t - FLARE) * 9), t)
      if (t > SCRATCH && t < FLARE + 0.1) range(9).forEach((i) => b.rect(tip.x - s.ahead * luck(i) * 26 * (t - SCRATCH) * 9, tip.y + (luck(i + 4) - 0.3) * 24, 2, 2, i % 2 ? '#ffd84a' : '#fff6cf'))
    }, 'front', true)
    s.flash(FLARE, '#ffd84a', 0.3)
  },
  onHit: (s, foe) => {
    s.burst(0, foe, geyser('dot'), SMOG[0])
    shock(s, 0, foe, { reach: 54, color: SMOG[0][1], rings: 1 })
    s.shake(0)
  },
})

// Nothing Happened: nobody even looked up
const TROUBLE = ['#1a1428', '#3a2c50', '#6a3f5c'] as const
const SITS = 0.34
const CHEWS = [0.1, 0.34, 0.58]
const NOTES = [0.5, 0.68, 0.86, 1.04, 1.22]
const hillOf = (s: Kit) => {
  const size = Math.min(s.wide ? 1.24 : 1.1, (s.teamMid.w + 50) / 185)
  return { size, x: inside(s, s.teamMid.x, 185 * size * 0.5 - 14), feet: s.teamMid.feet - 5 }
}
function legs(b: Brush, foot: Point, way: number, kick: number) {
  for (const i of [0, 1]) {
    const turn = kick * Math.sin(i * 2.2 + kick * 9) * 0.5
    const knee = { x: foot.x + way * 13, y: foot.y - 9 - i * 9 - turn * 16 }
    const heel = { x: foot.x + way * 28, y: foot.y - 3 - i * 8 - turn * 28 }
    b.stroke([foot, knee, heel], TROUBLE[0], 5, 3)
    b.stroke([foot, knee, heel], TROUBLE[2], 2, 1)
    b.rect(heel.x - (way < 0 ? 4 : 0), heel.y - 10, 5, 12, TROUBLE[0])
    b.rect(heel.x - (way < 0 ? 3 : -1), heel.y - 9, 3, 10, '#d9465a')
  }
}

const nothingHappened = scene({
  rise: 900, strike: 340, move: 'still', dark: 0.34, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const over = { x: s.teamMid.x, y: Math.max(26, s.teamMid.top - 6) }
    s.paint(0, 0.85, (b, k, t) => {
      const grown = ease.both(k)
      range(3).forEach((i) => b.disc(over.x, over.y, s.teamMid.w * (0.34 + i * 0.13) * grown, '#0d0818', 0.16, 0.3))
      scribble(b, over, s.teamMid.w * 0.52 * grown, 21 * grown, t, TROUBLE)
      // It means it
      if (k > 0.5) for (const way of [-1, 1]) b.poly([{ x: over.x + way * 5, y: over.y + 3 }, { x: over.x + way * 25, y: over.y - 9 }, { x: over.x + way * 21, y: over.y + 7 }], '#ff5a6a')
      range(5).forEach((i) => {
        const drop = (t * 1.6 + luck(i)) % 1
        if (drop < k) b.stroke([{ x: over.x + (i - 2) * s.teamMid.w * 0.2, y: over.y + 14 + drop * 16 }, { x: over.x + (i - 2) * s.teamMid.w * 0.2 + 4, y: over.y + 21 + drop * 16 }, { x: over.x + (i - 2) * s.teamMid.w * 0.2, y: over.y + 28 + drop * 16 }], '#ff5a6a', 1, 1, 0.8 * (1 - drop))
      })
    }, 'front', 'phase')
    // From left to right, as it is heard
    s.paint(0, 0.9, (b, k, t) => {
      const way = (share: number): Point => ({ x: share * s.width, y: s.height * 0.4 + Math.sin(share * 17) * 15 + Math.sin(share * 5) * 14 })
      range(12).forEach((i) => { const at = way(Math.max(0, k - 0.02 - i * 0.012)); if (i % 2 === 0) b.rect(at.x, at.y, 1, 1, '#fffaf0', 0.8 - i * 0.06) })
      const at = way(k)
      b.rect(at.x - 3, at.y - 2, 7, 4, '#1b1433')
      b.rect(at.x + 2, at.y - 2, 2, 2, '#ff5a6a')
      b.rect(at.x - 4 + (Math.floor(t * 40) % 2) * 3, at.y - 6, 4, 4, '#dff3ff', 0.9)
    })
    const mouth = { x: s.me.x + s.ahead * s.me.w * 0.42, y: s.me.top + s.me.h * 0.42 }
    s.paint(0, 0.9, (b, k, t) => {
      const chew = wobble(t, CHEWS, 26, 7)
      range(3).forEach((i) => b.stroke([mouth, { x: mouth.x + s.ahead * (5 + i * 2), y: mouth.y + i * 2 - 1 + chew * 3 }, { x: mouth.x + s.ahead * (10 + i * 2) * (1 - k * 0.7), y: mouth.y - 3 + i * 4 + chew * 5 }], i % 2 ? '#8fd05a' : '#5f9a3c', 2, 1))
    })
  },
  onStrike: (s) => {
    const { size, x, feet } = hillOf(s)
    const top = Math.max(26, s.teamMid.top - 6)
    const drop = (t: number) => (t < SITS ? mix(-150 * size, 0, ease.in(t / SITS)) : 0)
    const under = x + s.ahead * 185 * size * 0.44
    s.paint(0, SITS, (b, k, t) => scribble(b, { x: s.teamMid.x, y: mix(top, feet - 8, ease.in(span(k, 0.55, 1))) }, s.teamMid.w * (0.52 + k * 0.06), mix(21, 6, ease.in(span(k, 0.6, 1))), t, TROUBLE), 'back')
    s.paint(0, 1, (b, _, t) => {
      const give = t < SITS ? 0 : wobble(t, [SITS], 17, 7) * 0.06
      // Two feet, and then not even those
      if (t > SITS) legs(b, { x: under - s.ahead * 14, y: feet - 2 }, s.ahead, Math.max(0, 1 - (t - SITS) * 1.7))
      b.thing('barrow', { x, y: feet + drop(t), size, foot: true, wide: 1 + give, tall: 1 - give })
    }, 'back', true)
    puffs(s, SITS, { x, y: feet + 4 }, { count: 14, wide: 185 * size * 0.55, size: 9, lasts: 0.55, layer: 'back', colors: ['#e6f2c8', '#b9cf96', '#7f9a68'] })
    range(7).forEach((i) => s.paint(SITS, 0.4, (b, k) => b.stroke([{ x: under + s.ahead * k * (18 + i * 5), y: feet - 6 - luck(i) * 14 - k * 10 }, { x: under + s.ahead * (k * (18 + i * 5) + 5), y: feet - 9 - luck(i) * 16 - k * 10 }], TROUBLE[i % 3]!, 2, 1, 1 - k), 'back'))
    NOTES.forEach((at, i) => {
      const mate = s.team[i % s.team.length]!
      const spot = { x: mate.x + (i % 2 ? 0.52 : -0.5) * mate.w * (i > 2 ? 0.6 : 1), y: mate.feet + 5 + (i % 3) * 2 }
      s.thing('clover', at, 0.16, (k) => ({ ...spot, foot: true, frame: i === 4 ? Math.floor(k * 2.99) : Math.min(1, Math.floor(k * 2)), tall: 1 + Math.sin(k * Math.PI) * 0.3 }), 'front', true)
      s.paint(at, 0.45, (b, k) => range(4).forEach((n) => b.rect(spot.x + (n - 1.5) * 7 * ease.out(k), spot.y - 26 - k * 12 + Math.abs(n - 1.5) * 4, 2, 2, n % 2 ? '#fff6cf' : '#b8f08a', 1 - k)))
    })
    // The top is free again
    const perch = { x: x + s.ahead * 58 * size, y: feet - 56 * size }
    s.paint(0.62, 0.34, (b, k, t) => {
      const spot = between({ x: perch.x - s.ahead * 90, y: perch.y - 44 }, perch, ease.out(k), 10)
      b.thing('moundBird', { x: spot.x, y: spot.y + (k < 1 && Math.floor(t * 22) % 2 ? 2 : 0), foot: true, flip: s.ahead > 0, frame: t > 0.62 ? 1 : 0 })
    }, 'back', true)
    s.foes.forEach((foe, i) => {
      const at = 0.52 + i * 0.09
      const spot = { x: Math.max(18, Math.min(s.width - 18, foe.x - s.ahead * foe.w * 0.52)), y: foe.top + 4 }
      s.paint(at, 0.5, (b, _, t) => bubble(b, spot, ease.back(Math.min(1, t / 0.12)), Math.min(3, Math.floor((t - 0.1) / 0.16) + 1)), 'front', true)
    })
    s.burst(SITS, s.team, dome('leaf'), ['#8fd05a', '#e6f2c8', '#5f9a3c'])
  },
})

export const REED_ARRIVALS: Record<string, UltimateScene> = { outOfTheOven, smokeBreak, nothingHappened }
