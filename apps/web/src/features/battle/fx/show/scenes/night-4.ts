import { F } from '../../../../../life/frames'
import { rose, slash, twinkle } from '../../parts'
import type { Look } from '../brush'
import { between, ease, luck, mix, range, span, type Kit, type Layer } from '../kit'
import { rush, sky, smoke } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { darkness, inside } from './night-pieces'

const WOLF = '#12182b'
const MINT = '#8ff5d0'
type Paper = Parameters<Parameters<Kit['paint']>[2]>[0]

// What hunts in the dark
export const HUNT: Record<string, UltimateScene> = {
  // A kind little light. Do not look at what holds it
  comeCloser: scene({
    rise: 1080, strike: 480, move: 'gone', dark: 0.66, shots: { rise: { on: 'target', zoom: 1.3 }, strike: { on: 'target', zoom: 1.06 } },
    onRise: (s) => {
      s.paint(0, 1.12, (b, _, t) => lureLight(s, b, t, ease.out(span(t, 0, 0.3)), 1))
      s.burst(0.7, s.target, twinkle('dot', { count: 6, radius: 26, size: 2 }), ['#ffe98c'])
    },
    onStrike: (s) => {
      const { target } = s
      s.paint(0, 0.56, (b, k, t) => lureLight(s, b, t + 1.08, 1 - span(k, 0.74, 1), 1 + span(k, 0, 0.3) * 0.5))
      const bite = (t: number) => (t < 0.24 ? ease.in(span(t, 0.05, 0.24)) : 1 - ease.in(span(t, 0.38, 0.6)))
      const x = inside(s, target.x, 128)
      s.paint(0, 0.62, (b, _, t) => {
        const shut = bite(t)
        const jolt = t > 0.24 && t < 0.32 ? Math.sin(t * 160) * 2 : 0
        const [upper, lower] = [mix(-14, target.y + 26, shut) + jolt, mix(s.height + 14, target.y - 18, shut) - jolt]
        b.rect(0, lower + 60, s.width, s.height, '#160d24')
        b.thing('lowerJaw', { x, y: lower + 46 })
        b.rect(0, 0, s.width, Math.max(0, upper - 98), '#160d24')
        b.thing('upperJaw', { x, y: upper, foot: true })
      })
      s.shake(0.24, 'big')
      s.flash(0.25, '#c2577f', 0.3)
      s.burst(0.24, target, rose('fang', 5, { count: 14, radius: 70 }), ['#fff3d4', '#c2577f'])
    },
    onHit: (s, at) => {
      s.burst(0, at, rose('orb', 6, { count: 24, radius: 48 }), ['#c2577f', '#8a78c8', '#fff3d4'])
      if (at.id !== s.target.id) return
      // What it bit off goes home
      range(12).forEach((i) => s.paint(0.06 + i * 0.03, 0.4, (b, k) => {
        const spot = between(at, s.me, ease.in(k), 30 + luck(i) * 30)
        b.disc(spot.x, spot.y, 4 * (1 - k * 0.5), i % 2 ? '#ff6f91' : '#c3a8ff')
      }))
    },
  }),

  // The moon comes out, and it was never alone
  oldPack: scene({
    rise: 1100, strike: 520, move: 'howl', dark: 0.6, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'target', zoom: 1.14 } },
    onRise: (s) => {
      const moon = { x: s.width / 2, y: 52 }
      sky(s, 0, 0.4, '#1c3a4e', 0.8)
      s.paint(0, 0.5, (b, k) => {
        b.glow(moon.x, moon.y, 96, '#6fb5a6', 0.2 * k)
        b.disc(moon.x, moon.y, 60, '#e6efd2', k)
        for (const [x, y, r] of [[-26, -14, 12], [18, 10, 16], [-10, 30, 8], [30, -24, 7]] as const) b.disc(moon.x + x, moon.y + y, r, '#c9d6b6', k)
      }, 'floor', true)
      range(6).forEach((i) => s.paint(0, 0.8, (b, k) => {
        const way = i % 2 ? 1 : -1
        const [x, y] = [moon.x + way * (6 + i * 9 + ease.both(k) * 130), moon.y - 40 + i * 15]
        const alpha = span(k, 0, 0.16) * (1 - span(k, 0.8, 1))
        range(4).forEach((puff) => b.disc(x + (puff - 1.5) * 19, y + (puff % 2) * 4, 13 + luck(puff + i) * 8, i % 3 ? '#2a4d63' : '#3c6478', alpha, 0.62))
      }, 'floor'))
      packOf(s).forEach(({ x, feet, looks }, i) => {
        const up = 0.4 + i * 0.09
        wolf(s, up, 1.2 - up, (_, t) => { const out = span(t, 0, 0.24); return { x, y: feet, foot: true, tall: ease.back(out), wide: 1.4 - 0.4 * out, flip: looks > 0 } })
        smoke(s, up, { x, y: feet }, { count: 6, reach: 24, size: 7, colors: ['#5d8c98', '#3c6478', '#1c3a4e'], lasts: 0.45, rise: 8, layer: 'back' })
      })
      s.paint(0.9, 0.3, (b, k) => packOf(s).forEach(({ x, feet, looks }) => wolfEye(b, x + looks * 20, feet - 49, ease.out(span(k, 0, 0.3)))), 'back')
      s.shake(0.9)
    },
    onStrike: (s) => {
      const { target } = s
      packOf(s).forEach(({ x, feet, looks }, i) => {
        const landing = { x: target.x - looks * 10 + (i - 2) * 6, y: target.feet - (i % 2) * 8 }
        const go = 0.04 + i * 0.045
        const spot = (k: number) => between({ x, y: feet }, landing, k, 40 + (i % 3) * 14)
        wolf(s, 0, go, () => ({ x, y: feet, flip: looks > 0 }))
        wolf(s, go, 0.26, (k) => ({ ...spot(ease.both(k)), flip: looks > 0, turn: looks * mix(-0.07, 0.08, k) }), { frame: F.strike, layer: 'front' })
        s.paint(go, 0.26, (b, k) => {
          const now = spot(ease.both(k))
          b.rect(now.x + looks * 22 - (looks > 0 ? 18 : 0), now.y - 41, 18, 2, MINT, 0.6)
          wolfEye(b, now.x + looks * 23, now.y - 41, 1)
        })
        s.paint(go + 0.24, 0.18, (b, k) => range(3).forEach((claw) => {
          const from = { x: landing.x - looks * 16 + claw * 8, y: target.y - 30 + i * 4 }
          const to = { x: from.x + looks * 30, y: from.y + 44 }
          b.stroke([between(from, to, span(k, 0.4, 1)), between(from, to, span(k, 0, 0.5))], claw === 1 ? '#ffffff' : MINT, 1, 4)
        }))
      })
      rush(s, 0, 0.3, { count: 14, color: MINT, alpha: 0.4 })
      s.shake(0.3)
      s.shake(0.48, 'big')
    },
    onHit: (s, at) => {
      s.burst(0, at, [slash(3, { size: 4 }), rose('orb', 5, { count: 26, radius: 54 })], [MINT, '#ffffff', '#33456a'])
      // The pack stays around
      const homes = s.cast.wide ? packOf(s).filter(({ x }) => Math.abs(x - s.teamMid.x) < Math.abs(x - s.foeMid.x)) : [0.36, 0.7].map((share) => ({ x: s.width * share, feet: s.teamMid.feet - 18 }))
      homes.forEach(({ x, feet }, i) => {
        wolf(s, 0.1 + i * 0.06, 0.26, (k) => ({ x, y: feet, foot: true, tall: ease.back(k), alpha: k, flip: s.ahead > 0 }), { stays: true })
        s.paint(0.4, 0.2, (b, k, t) => wolfEye(b, x + s.ahead * 20, feet - 49, Math.sin(t * 3 + i * 2) > -0.94 ? k : 0), 'back', true)
      })
    },
  }),
}

// In every gap, looking at the target
function packOf(s: Kit) {
  const { target } = s
  const ground = s.cast.wide ? s.teamMid.feet - 14 : mix(s.teamMid.feet, s.foeMid.feet, 0.62)
  return range(5).map((i) => {
    const x = s.width * (0.13 + i * 0.185)
    return { x, feet: ground - (i % 2) * 8, looks: x < target.x ? 1 : -1 }
  })
}
// A shape with moonlight on its back
function wolf(s: Kit, from: number, lasts: number, path: (share: number, seconds: number) => Look, { frame = F.idle[0], layer = 'back', stays = false }: { frame?: number; layer?: Layer; stays?: boolean } = {}) {
  s.echo(from, lasts, (k, t) => { const spot = path(k, t); return { ...spot, y: spot.y - 2, x: spot.x - (spot.flip ? 1 : -1) } }, { frame, view: 'front', layer, stays, tint: '#6fb5a6' })
  s.echo(from, lasts, path, { frame, view: 'front', layer, stays, tint: WOLF })
}
function wolfEye(b: Paper, x: number, y: number, open: number) {
  if (open < 0.1) return
  b.glow(x, y, 7, MINT, 0.5 * open)
  b.rect(x - 3, y - 1, 6, 3 * open, MINT)
  b.rect(x - 1, y - 1, 2, 2 * open, '#ffffff')
}


function lureLight(s: Kit, b: Paper, t: number, dark: number, bright: number) {
  const { target } = s
  const lit = ease.back(span(t, 0.24, 0.5)) * bright
  const lamp = { x: target.x + Math.sin(t * 3.6) * 11, y: Math.max(20, target.top - 6) + Math.sin(t * 7.2) * 2 }
  const flicker = Math.sin(t * 31) * 1.5
  darkness(b, 0.97 * dark, lit > 0.05 ? [{ x: lamp.x, y: lamp.y + 16, radius: 44 * lit + flicker }] : [])
  if (dark < 0.4) return
  const root = { x: target.x - s.ahead * 74, y: -8 }
  b.stroke(range(13).map((i) => between(root, lamp, i / 12, 26)), '#7a4a94', 5, 2)
  b.glow(lamp.x, lamp.y, 17 * lit, '#ffd84a', 0.5)
  b.rect(lamp.x - 4, lamp.y - 6, 8, 2, '#e0a63c')
  b.disc(lamp.x, lamp.y, 5, lit > 0.2 ? '#fff6cf' : '#5a5878')
  b.rect(lamp.x - 3, lamp.y + 5, 6, 2, '#e0a63c')
}
