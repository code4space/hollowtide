import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { drift, geyser, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { lightning, shock, splash } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { wobble } from './arrival-pieces'
import { amid, inside } from './land-kit'
import { WATER } from './shore-pieces'

// I Meant to Do That: a bow, a run, and then physics
const [RUNS, SLIPS] = [0.34, 0.57]
const CROCKERY = [0.41, 0.51, 0.58, 0.71, 0.78, 0.93]
const [LID, PROUD] = [0.97, 0.7]
// Turns around its middle, though it is drawn from the feet
const around = ({ x, y }: Point, tall: number, turn: number): Point => ({ x: x - Math.sin(turn * Math.PI * 2) * tall * 0.5, y: y + Math.cos(turn * Math.PI * 2) * tall * 0.5 })
// Where the puddle was all along
const slipAt = (s: Kit): Point => ({ x: mix(s.me.x, s.target.x, s.wide ? 0.5 : 0.36), y: mix(s.me.feet, s.target.feet, s.wide ? 0.6 : 0.42) })
const landAt = (s: Kit): Point => ({ x: inside(s, s.target.x - s.ahead * (s.target.w * 0.5 + (s.wide ? 24 : 6)), 26), y: s.target.feet + (s.wide ? 6 : 20) })
function puddle(b: Brush, { x, y }: Point, wide: number, t: number) {
  b.disc(x, y, wide, '#1d5c9e', 0.9, 0.24)
  b.disc(x, y - 1, wide * 0.88, WATER[0], 0.95, 0.22)
  b.rect(x - wide * 0.5 + Math.sin(t * 5) * 2, y - 2, wide * 0.4, 1, WATER[1])
  b.rect(x + wide * 0.1, y + 2, wide * 0.34, 1, WATER[1])
}
function boast(b: Brush, { x, y }: Point, k: number) {
  range(5).forEach((i) => {
    const angle = (-0.5 + (i - 2) * 0.13) * Math.PI
    const point = (far: number) => ({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far })
    b.stroke([point(16 + k * 12), point(16 + k * 12 + 11 * (1 - k))], '#ffd84a', 3, 1, 1 - k * 0.5)
  })
}

const meantToDoThat = scene({
  rise: 800, strike: 150, move: 'gone', dark: 0.36, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const [slip, land] = [slipAt(s), landAt(s)]
    s.paint(0, 0.8, (b, _, t) => puddle(b, { x: slip.x, y: slip.y + 2 }, 20, t), 'floor', true)
    // First the applause it already hears
    s.paint(0.02, 0.3, (b, k) => boast(b, { x: s.me.x, y: s.me.top + 10 }, k))
    s.echo(0, 0.95, (_, t) => {
      if (t < RUNS) return { x: s.me.x, y: s.me.feet, turn: Math.sin(span(t, 0.06, 0.32) * Math.PI) * 0.09 * s.ahead, tall: 1 - Math.sin(span(t, 0.06, 0.32) * Math.PI) * 0.1, frame: F.joy }
      if (t < SLIPS) {
        const k = span(t, RUNS, SLIPS)
        const at = between({ x: s.me.x, y: s.me.feet }, slip, ease.in(k))
        return { ...at, y: at.y - Math.abs(Math.sin(k * 14)) * 5, turn: 0.03 * s.ahead, frame: F.walk[Math.floor(t * 26) % 4]! }
      }
      // Feet first, then not
      const k = span(t, SLIPS, 0.95)
      const turn = s.ahead * (-0.06 + k * 0.5)
      const middle = between({ x: slip.x, y: slip.y - s.me.h * 0.5 }, { x: land.x, y: land.y - s.me.h * 0.4 }, k, s.wide ? 30 : 40)
      return { ...around(middle, s.me.h, turn), turn, frame: F.hurt }
    }, { frame: F.joy, stays: 'phase' })
    s.paint(RUNS, SLIPS - RUNS, (b, _, t) => range(5).forEach((i) => { const k = span(t, i * 0.04, i * 0.04 + 0.16); if (k > 0 && k < 1) b.disc(mix(s.me.x, slip.x, i / 5) - s.ahead * 10, mix(s.me.feet, slip.y, i / 5) - k * 5, 6 * (1 - k) + 1, '#d8c6a8', 1, 0.7) }))
    splash(s, SLIPS, { x: slip.x, y: slip.y, feet: slip.y + 2 }, { wide: 26, tall: 26, lasts: 0.36, colors: [WATER[0], WATER[1], WATER[2]] })
    s.paint(SLIPS, 0.24, (b, k) => range(4).forEach((i) => b.stroke([{ x: slip.x + s.ahead * (6 + i * 5), y: slip.y - 26 - i * 8 - k * 20 }, { x: slip.x + s.ahead * (16 + i * 7), y: slip.y - 32 - i * 8 - k * 26 }], '#ffffff', 2, 1, 1 - k)))
  },
  onStrike: (s) => {
    const land = landAt(s)
    s.paint(0.05, 1, (b, k, t) => puddle(b, land, 34 * ease.back(Math.min(1, t * 9)) + k * 4, t), 'floor', true)
    // Upside down is also a way to stand
    s.echo(0, 1, (_, t) => {
      if (t < 0.1) return { ...around({ x: land.x, y: land.y - s.me.h * 0.5 }, s.me.h, s.ahead * 0.47), turn: s.ahead * 0.47, frame: F.hurt }
      return { x: land.x + Math.sin(t * 34) * 2.4 * Math.exp(-t * 2), y: land.y - s.me.h * 0.8 + Math.sin(t * 20) * 1.5, turn: 0.5 + Math.sin(t * 23) * 0.022, alpha: t > PROUD ? 0 : 1, frame: F.hurt }
    }, { frame: F.hurt, stays: true })
    s.paint(0.1, PROUD - 0.1, (b, _, t) => { b.disc(land.x, land.y - 1, 17, WATER[2], 1, 0.3); b.hoop(land.x, land.y - 1, 18 + (t * 30) % 12, WATER[1], 1, 0.7, 0.3) })
    splash(s, PROUD, { ...land, feet: land.y + 2 }, { wide: 30, tall: 44, lasts: 0.4, colors: [WATER[0], WATER[1], WATER[2]] })
    // As if it had been in the plan
    s.echo(PROUD, 1, (_, t) => { const up = ease.back(Math.min(1, t / 0.14)); return { x: land.x, y: land.y + (1 - up) * 40, tall: 1 + Math.sin(Math.min(1, t * 5) * Math.PI) * 0.12 } }, { frame: F.cast, view: 'front', stays: true })
    s.paint(PROUD + 0.1, 0.34, (b, k) => boast(b, { x: land.x, y: land.y - s.me.h * 0.86 }, k))
    // The kitchen was next door
    CROCKERY.forEach((at, i) => {
      const x = inside(s, s.foeMid.x + (luck(i * 3 + 1) - 0.5) * s.foeMid.w * 1.05, 20)
      const ground = s.foeMid.feet + 6 + (i % 3) * 4
      const [push, frame] = [(luck(i + 9) - 0.5) * 34, [1, 0, 2, 1, 4, 0][i]!]
      s.paint(at - 0.2, 1, (b, _, t) => {
        const falls = t < 0.2
        const hop = falls ? 0 : Math.max(0, Math.sin(Math.min(1, (t - 0.2) / 0.22) * Math.PI)) * 14
        const slides = falls ? 0 : ease.out(span(t, 0.2, 0.42)) * push
        b.disc(x + slides, ground + 1, 11, '#1b1433', 0.3, 0.3)
        b.thing('crockery', { x: x + slides, y: (falls ? mix(-34, ground, ease.in(t / 0.2)) : ground - hop) + 2, foot: true, frame, turn: falls ? (luck(i) - 0.5) * 0.4 : (i % 2 ? 0.02 : -0.03) })
      }, i % 2 ? 'front' : 'back', true)
      s.paint(at, 0.2, (b, k) => range(5).forEach((n) => b.stroke([{ x: x + (n - 2) * 6 * (1 + k), y: ground - 12 - k * 16 }, { x: x + (n - 2) * 8 * (1 + k), y: ground - 18 - k * 20 }], '#fffaf0', 2, 1, 1 - k)))
    })
    // The lid takes its time, as they do
    const lid = { x: inside(s, land.x + s.ahead * -34, 22), y: land.y + 9 }
    s.paint(0.62, 1, (b, _, t0) => {
      const t = t0 + 0.62
      const rolls = ease.out(span(t, 0.62, LID))
      const tips = t < LID ? 1 : Math.max(0.12, 1 - (t - LID) * 1.5)
      const x = mix(s.foeMid.x, lid.x, rolls)
      const y = mix(s.foeMid.feet + 4, lid.y, rolls)
      if (t < LID) b.thing('crockery', { x, y: y - 13, frame: 3, turn: 0.25 - s.ahead * rolls * 1.5 })
      else b.thing('crockery', { x, y, foot: true, frame: 3, turn: Math.sin(t * (34 + (t - LID) * 40)) * 0.05 * tips })
    }, 'front', true)
  },
  onHit: (s, foe, count) => {
    if (count === 1) {
      splash(s, 0, { ...foe, feet: foe.feet + 5 }, { wide: foe.w * 0.72, tall: 54, lasts: 0.46, colors: [WATER[0], WATER[1], WATER[2]] })
      s.burst(0, foe, [geyser('drop'), drift('feather', { count: 10, size: 2 })], ['#fffaf0', WATER[1], WATER[0]])
      shock(s, 0, foe, { reach: 80, color: WATER[1], rings: 2 })
      s.shake(0, 'big')
      return
    }
    // One size fits all
    s.thing('bucket', 0, 1, (_, t) => { const rings = wobble(t, [0], 46, 5); return { x: foe.x + rings * 1.5, y: foe.top + Math.min(30, foe.h * 0.44), foot: true, size: Math.max(0.9, Math.min(1.5, foe.w / 42)), turn: rings * 0.05, tall: 1 - Math.exp(-t * 14) * 0.2 } }, 'front', true)
    s.paint(0, 0.3, (b, k) => range(8).forEach((i) => {
      const angle = (i / 8) * Math.PI * 2
      const point = (far: number) => ({ x: foe.x + Math.cos(angle) * far, y: foe.top + 8 + Math.sin(angle) * far })
      b.stroke([point(20 + ease.out(k) * 26), point(29 + ease.out(k) * 26)], '#ffe45a', 3, 1, 1 - k)
    }))
    s.shake(0)
  },
})

// Full Pouch: saved up for exactly this
const CHARGE = ['#ffd84a', '#fff6cf', '#c98a2a'] as const
const PUTS = range(5).map((i) => i * 0.135)
const LATE = 0.07
const [GIVES, STACKS] = [0.08 + LATE, 0.62 + LATE]
const [NOTE, ROW] = [0.07, 0.115]
const CLOSES = 1.2 + LATE
const FULL = [0, 0, 1, 2, 3]
const pouchOf = (s: Kit) => {
  const x = amid(s).x
  const feet = s.wide ? amid(s).feet - 2 : Math.max(s.teamMid.top, s.foeMid.top) + 20
  const size = s.wide ? 1.1 : 1
  return { x, feet, size, mouth: { x, y: feet - 66 * size } }
}
// Between two brass balls that have never got on
function arcAcross(b: Brush, { x, y }: Point, size: number, t: number) {
  const beat = Math.floor(t * 26)
  const path = range(6).map((i) => ({ x: x + mix(-7, 7, i / 5) * size, y: y - Math.sin((i / 5) * Math.PI) * 15 * size + (luck(beat * 7 + i) - 0.5) * 7 }))
  b.stroke(path, CHARGE[0], 3)
  b.stroke(path, '#ffffff', 1)
}

const fullPouch = scene({
  rise: 750, strike: 150, move: 'stand', dark: 0.5, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const { x, feet, size, mouth } = pouchOf(s)
    s.paint(0, 0.75, (b, _, t) => {
      const eaten = PUTS.filter((at) => t >= at + 0.11).length
      const give = wobble(t, PUTS.map((at) => at + 0.11), 40, 12) * 0.09
      b.glow(x, feet - 40 * size, 40 + eaten * 13, CHARGE[0], 0.05 + eaten * 0.03)
      b.thing('pouch', { x, y: feet, size: size * mix(0.74, 1, ease.back(Math.min(1, t / 0.1))), foot: true, frame: FULL[Math.max(0, eaten - 1)]!, wide: 1 + give, tall: 1 - give })
      if (eaten > 1) arcAcross(b, { x, y: feet - 92 * size }, size, t)
    }, 'back', 'phase')
    PUTS.forEach((at, i) => {
      const from = { x: i % 2 ? s.width + 12 : -12, y: s.height * (0.3 + luck(i + 2) * 0.34) }
      s.paint(at - 0.1, 0.21, (b, k, t) => {
        range(5).forEach((n) => { const past = between(from, mouth, Math.max(0, k - n * 0.05), 40); b.rect(past.x - 3 + n / 2, past.y - 3 + n / 2, 7 - n, 7 - n, CHARGE[0], 0.7 - n * 0.12) })
        b.thing('chargeCube', { ...between(from, mouth, k, 40), size: 1.5 - k * 0.6, frame: Math.floor(t * 24) % 4 })
      })
      s.paint(at + 0.11, 0.14, (b, k) => b.hoop(mouth.x, mouth.y, 8 + k * 22, CHARGE[1], 2, 1 - k, 0.4))
    })
  },
  onStrike: (s) => {
    const { x, feet, size, mouth } = pouchOf(s)
    s.paint(0, 1, (b, _, t) => {
      const open = t > 0.04 && t < CLOSES
      const give = wobble(t, [0.04, CLOSES], 32, 8) * 0.12
      if (open) for (const way of [-1, 0, 1]) b.ray(mouth, { x: mouth.x + way * 34, y: mouth.y - 74 }, 15 * size, 24, CHARGE[0], 0.2 + 0.05 * Math.sin(t * 20 + way))
      b.thing('pouch', { x, y: feet, size, foot: true, frame: open ? 4 : t < 0.1 ? 3 : 0, wide: 1 - give, tall: 1 + give })
    }, 'back', true)
    s.flash(0.05, CHARGE[1], 0.3)
    s.shake(0.05)
    // Six notes, two for each
    range(6).forEach((i) => {
      const mate = s.team[i % s.team.length]!
      const at = GIVES + i * NOTE
      const lands = { x: mate.x + (i > 2 ? 9 : -9), y: mate.y - 6 }
      s.paint(at - 0.05, 0.26, (b, k, t) => b.thing('chargeCube', { ...between(mouth, lands, k, 62), size: 1.4, frame: Math.floor(t * 26 + i) % 4 }))
      s.paint(at + 0.2, 0.3, (b, k) => { b.disc(lands.x, lands.y, 15 * (1 - k), CHARGE[1], 0.8); b.hoop(lands.x, lands.y, 8 + ease.out(k) * 24, CHARGE[0], 3, 1 - k) })
      s.burst(at + 0.2, lands, twinkle('plus', { count: 4, radius: 20, size: 2 }), CHARGE)
    })
    // Five notes, and everybody has a house
    s.team.forEach((mate) => range(5).forEach((i) => {
      const at = STACKS + i * ROW
      const spot = brickOf(mate, i)
      s.paint(at - 0.1, 0.1, (b, k, t) => {
        const give = t < 0.1 ? 0 : Math.exp(-(t - 0.1) * 16) * 0.3
        const { x: from, y } = between(mouth, spot, ease.in(k), 30)
        b.thing('chargeCube', { x: from, y, size: 1.24, frame: t < 0.1 ? Math.floor(t * 40) % 4 : 0, wide: 1 + give, tall: 1 - give })
        if (t > 0.1) b.glow(spot.x, spot.y, 19, CHARGE[0], 0.12 + 0.05 * Math.sin(t * 12 + i))
      }, 'front', true)
    }))
    const done = STACKS + 4 * ROW + 0.02
    s.team.forEach((mate) => {
      for (const [a, z] of [[0, 2], [2, 4], [4, 3], [3, 1]] as const) lightning(s, done, 0.34, brickOf(mate, a), brickOf(mate, z), { colors: CHARGE, thick: 3, bend: 6 })
      shock(s, done, mate, { reach: 44, color: CHARGE[0], rings: 1 })
    })
  },
})
// Left, right, left, right, and the roof
function brickOf({ x, w, feet, top }: Body, i: number): Point {
  const half = Math.min(33, w * 0.5 + 5)
  const high = Math.min(62, feet - top + 6)
  if (i === 4) return { x, y: feet - high - 5 }
  return { x: x + (i % 2 ? half : -half) * (i > 1 ? 0.92 : 1), y: feet - 6 - (i > 1 ? high * 0.52 : 0) }
}

export const YOUNG_ARRIVALS: Record<string, UltimateScene> = { meantToDoThat, fullPouch }
