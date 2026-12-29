import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { drift, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, splash } from '../pieces'
import type { PropName } from '../props'
import { scene, type UltimateScene } from '../scene'
import { above, besides, snore, wing, wobble } from './arrival-pieces'
import { EVERYONE_TO_BED } from './arrivals-bed'
import { amid, puffs, stream } from './land-kit'
import { breaker, FROST, shards, spikes, tone, WATER } from './shore-pieces'

// One Long Brrr: a word so cold that it can be dropped on somebody
const VENOM = ['#a5e04a', '#6fae2e', '#e0ff9a'] as const
const SAID = 0.64
const AMONG = 0.17
const mouthOf = ({ me, ahead }: Kit): Point => ({ x: me.x + ahead * me.w * 0.32, y: me.top + me.h * 0.24 })
interface Letter extends Point { name: PropName; size: number; at: number; falls: number; on?: Body }
// It reads from left to right, whoever says it
function wordOf(s: Kit): Letter[] {
  const mouth = mouthOf(s)
  const backwards = s.wide && s.ahead < 0
  const foes = [...s.foes].sort((a, b) => (backwards ? b.x - a.x : a.x - b.x))
  // Two lines where the stage is narrow
  const [from, row] = s.ahead > 0 ? [0.36, amid(s).feet - 24] : [0.44, Math.min(...foes.map(({ top }) => top)) - 46]
  const first = s.wide ? { x: mouth.x + s.ahead * 24, y: Math.max(34, mouth.y - 4) } : { x: s.width * from, y: row }
  const second = s.wide ? between(first, { x: foes[0]!.x, y: foes[0]!.top }, 0.52, 10) : { x: s.width * (from + 0.24), y: row }
  const spots = [
    { ...first, falls: SAID }, { ...second, falls: SAID },
    ...foes.map((on) => ({ x: on.x, y: Math.max(s.wide ? 46 : 40, on.top - 6), falls: SAID + s.foes.indexOf(on) * AMONG, on })),
  ]
  return spots.map((spot, i) => {
    const last = i === spots.length - 1
    const isFirst = backwards ? last : i === 0
    const size = (isFirst ? (last ? 1.7 : 1.16) : last || i < 2 ? 1.2 : 1.36) * (s.wide ? 1 : 0.84)
    return { ...spot, size, name: isFirst ? 'iceB' : i < 2 ? 'iceRSmall' : last ? 'iceRTall' : 'iceR', at: (i / spots.length) * 0.5 }
  })
}

const oneLongBrrr = scene({
  rise: 700, strike: 150, lead: 490, move: 'shiver', dark: 0.5, shots: { strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const mouth = mouthOf(s)
    s.burst(0.05, mouth, drift('flake', { count: 22, size: 2 }), FROST)
    // All the warmth goes in
    range(26).forEach((i) => s.paint(luck(i) * 0.42, 0.26, (b, k) => {
      const angle = luck(i + 5) * Math.PI * 2
      const far = (1 - ease.in(k)) * (60 + luck(i + 9) * 50)
      const at = (more: number) => ({ x: mouth.x + Math.cos(angle) * (far + more), y: mouth.y + Math.sin(angle) * (far + more) * 0.7 })
      b.stroke([at(0), at(10)], i % 4 ? FROST[1] : VENOM[0], 2, 1, 0.4 + k * 0.6)
    }))
    s.paint(0.1, 0.6, (b, k) => b.disc(s.me.x, s.me.feet, s.me.w * (0.4 + k * 0.7), FROST[1], 0.5, 0.24), 'floor', true)
  },
  onStrike: (s) => {
    const word = wordOf(s)
    const mouth = mouthOf(s)
    const low = s.foeMid.feet
    // The ground takes it badly
    s.paint(0, SAID, (b, k) => range(26).forEach((i) => {
      const share = i / 25
      if (share > k * 1.1) return
      const spot = between({ x: s.me.x, y: s.me.feet + 2 }, { x: s.foeMid.x + (luck(i) - 0.5) * s.foeMid.w * 1.1, y: low + 2 }, share)
      b.disc(spot.x, spot.y + (luck(i + 7) - 0.5) * 12, 16 + luck(i + 3) * 18, i % 3 ? '#bfe6f5' : '#e8f8ff', 0.55, 0.22)
    }), 'floor', true)
    // Breath, with something green in it
    range(34).forEach((i) => s.paint((i / 34) * (SAID - 0.2), 0.3, (b, k) => {
      const end = { x: s.foeMid.x + (luck(i) - 0.3) * s.foeMid.w * 0.6, y: s.foeMid.top + 8 + luck(i + 4) * 44 }
      const spot = (share: number) => { const at = between(mouth, end, Math.max(0, Math.min(1, share)), 16); return { x: at.x, y: at.y + Math.sin(share * 9 + i) * 7 } }
      const long = 0.05 + luck(i + 8) * 0.08
      b.stroke([spot(k), spot(k + long * 0.5), spot(k + long)], i % 4 ? FROST[i % 2]! : VENOM[0], 2 + (i % 3 ? 0 : 1), 1, 0.9 * Math.sin(k * Math.PI))
    }, 'back'))
    word.forEach((letter, i) => s.paint(letter.at, 1, (b, _, t0) => {
      const t = t0 + letter.at
      const grown = ease.back(Math.min(1, t0 / 0.14))
      const spot = between(mouth, letter, ease.out(Math.min(1, t0 / 0.14)))
      const drop = letter.on ? ease.in(span(t, letter.falls - 0.09, letter.falls)) * (letter.on.feet - letter.y - 30) : 0
      if (t > letter.falls) return
      const shakes = Math.floor(t * 44) % 2 ? 1 : -1
      if (letter.on) b.disc(letter.on.x, letter.on.feet, 12 + 14 * grown, '#14203a', 0.4, 0.26)
      b.thing(letter.name, { x: spot.x + shakes, y: spot.y + drop, size: letter.size * grown, turn: shakes * 0.006 + (i % 2 ? 0.012 : -0.012) })
    }, 'front', true))
    word.filter(({ on }) => !on).forEach((letter, i) => shards(s, SAID, letter, { count: 12, reach: 44, size: 7, colors: [FROST[0], FROST[1], VENOM[0]], seed: i }))
    s.shake(SAID, 'big')
    s.flash(SAID, '#e8f8ff', 0.4)
  },
  onHit: (s, foe, count) => {
    shards(s, 0, { x: foe.x, y: foe.feet - 26 }, { count: 20, reach: 62, size: 11, colors: [FROST[0], FROST[1], VENOM[0]], seed: count * 7 })
    spikes(s, 0, foe, { count: 7, tall: 34, wide: foe.w * 0.62, stays: true, seed: count, layer: 'back' })
    spikes(s, 0.02, { ...foe, feet: foe.feet + 5 }, { count: 4, tall: 17, wide: foe.w * 0.56, stays: true, seed: count + 4 })
    shock(s, 0, foe, { reach: 62, color: FROST[1] })
    s.shake(0, count === 1 ? 'big' : 'small')
  },
})

// As It Should Have Gone: the reflection has practised
const LIGHT = ['#f4fbff', '#bfe4fa', '#7fb6e6'] as const
const DEEP = ['#0c1a3c', '#1c3a6c', '#4d86c0'] as const
const SLIPS = [0, 0.17, 0.34, 0.54]
const PLOP = 0.7
const ECHOES = [0.1, 0.27, 0.44, 0.61, 0.84]
const HOME = 0.72
const POSES = [F.windup, F.hurt, F.strike, F.sad]
const shoreOf = (s: Kit) => Math.min(s.teamMid.feet, s.foeMid.feet) - 34
// Lies on the water, not in the air
function flat(b: Brush, y: number, draw: () => void) {
  b.ctx.save()
  b.ctx.translate(0, Math.round(y))
  b.ctx.scale(1, 0.5)
  draw()
  b.ctx.restore()
}
function water(b: Brush, s: Kit, k: number, t: number) {
  const shore = shoreOf(s)
  b.ctx.save()
  b.ctx.beginPath()
  b.ctx.rect(0, shore, s.width, s.height - shore)
  b.ctx.clip()
  const far = ease.both(k) * s.width * 1.15
  const tall = s.wide ? 0.4 : 1
  b.disc(s.me.x, s.me.feet, far, DEEP[2], 1, tall)
  b.disc(s.me.x, s.me.feet, Math.max(0, far - 3), DEEP[0], 1, tall)
  range(16).forEach((i) => {
    const y = shore + 4 + (i / 16) * (s.height - shore)
    const x = (luck(i) * s.width + Math.sin(t * 1.4 + i) * 9)
    if (Math.abs(x - s.me.x) < far * 0.9) b.rect(x, y, 14 + luck(i + 4) * 30, 1, DEEP[i % 3 ? 1 : 2], 0.8)
  })
  b.ctx.restore()
}

const asItShouldHaveGone = scene({
  rise: 850, strike: 150, move: 'gone', dark: 0.6, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    s.echo(0, 0.85, (_, t) => {
      const n = SLIPS.filter((at) => t >= at).length - 1
      const falls = wobble(t, SLIPS, 24, 6)
      return { x: s.me.x + [0, -5, 6, 2][n]! * s.ahead + falls * 5, y: s.me.feet, turn: (n === 3 ? 0.02 : [0.05, -0.07, 0.09][n]!) * s.ahead + falls * 0.05, tall: n === 3 ? 0.94 : 1, frame: POSES[n] }
    }, { frame: F.hurt, stays: 'phase', layer: 'front' })
    SLIPS.forEach((at, i) => {
      s.paint(at, 0.3, (b, k) => {
        const spot = { x: s.me.x + (i % 2 ? -1 : 1) * (s.me.w * 0.5 + 6 + k * 10), y: s.me.top + 14 - k * 12 }
        for (const way of [-1, 1]) b.stroke([{ x: spot.x - 4, y: spot.y - 4 * way }, { x: spot.x + 4, y: spot.y + 4 * way }], '#ff7a8a', 2, 2, 1 - k)
      })
      puffs(s, at, { x: s.me.x, y: s.me.feet + 2 }, { count: 4, wide: 24, size: 5, lasts: 0.24 })
    })
    // One tear, and it is enough
    s.paint(0.54, PLOP - 0.54, (b, k) => { const y = mix(s.me.top + 16, s.me.feet, ease.in(k)); const x = s.me.x + s.ahead * 16; b.poly([{ x, y: y - 7 }, { x: x + 3, y }, { x, y: y + 3 }, { x: x - 3, y }], LIGHT[1]) })
    s.paint(PLOP, 0.3, (b, k, t) => water(b, s, k, t), 'floor', true)
    tone(s, PLOP, { x: s.me.x, y: s.me.feet }, { rings: 2, reach: 60, color: LIGHT[1], layer: 'floor' })
    s.paint(PLOP + 0.04, 0.12, (b, k) => flat(b, s.me.feet + 10, () => b.thing('betterBird', { x: s.me.x, y: 0, size: 0.8, alpha: k * 0.8, frame: 0 })), 'floor', 'phase')
  },
  onStrike: (s) => {
    const mine = s.teamMid.feet + (s.wide ? 6 : 14)
    const theirs = s.foeMid.feet + (s.wide ? 6 : 10)
    s.echo(0, 1, (_, t) => ({ x: s.me.x, y: s.me.feet, tall: 1 + Math.sin(t * 3) * 0.02 }), { frame: F.cast, stays: true })
    s.paint(0, 1.05, (b, _, t) => {
      const over = ease.out(span(t, 0, 0.1))
      const back = ease.both(span(t, 0.3, 0.66))
      const spot = { x: mix(mix(s.me.x, s.foeMid.x, over), s.teamMid.x, back), y: mix(mix(s.me.feet, theirs, over), mine, back) }
      const frame = t < 0.1 ? 2 : t < 0.26 ? 3 : t < 0.36 ? 1 : t < 0.5 ? 2 : t < 0.6 ? 1 : 2
      const long = s.wide ? 1.75 : 1.24
      b.glow(spot.x, spot.y, 60, LIGHT[2], 0.22)
      flat(b, spot.y, () => b.thing('betterBird', { x: spot.x, y: 0, size: long, turn: s.wide ? s.ahead * 0.13 * (over - back * 2 + span(t, 0.66, 0.8)) : 0, frame, alpha: 0.96 }))
      // Water never keeps quite still
      range(7).forEach((i) => b.rect(spot.x - 100 + luck(i) * 150, spot.y - 34 + i * 12 + Math.sin(t * 5 + i) * 2, 34 + luck(i + 3) * 40, 1, DEEP[0], 0.7))
    }, 'floor', true)
    ECHOES.forEach((at, i) => tone(s, at, { x: mix(s.foeMid.x, s.teamMid.x, i / 4), y: mix(theirs, mine, i / 4) }, { rings: 1, reach: 70, color: LIGHT[2], layer: 'floor', thick: 2 }))
    // What it does down there happens up here
    s.foes.forEach((foe, i) => {
      const [at, way] = [0.05 + i * 0.05, i % 2 ? -1 : 1]
      s.paint(at, 0.42, (b, k) => {
        const [open, fades] = [ease.out(span(k, 0, 0.4)), 1 - span(k, 0.55, 1)]
        wing(b, { x: foe.x - way * foe.w * 0.55, y: foe.feet + 6 }, foe.h * 1.35 * open, [mix(-0.02, 0.1, open), mix(0.02, 0.3, open)], way, LIGHT, fades)
      })
      splash(s, at, { ...foe, feet: foe.feet + 4 }, { wide: foe.w * 0.6, tall: 34, colors: [DEEP[2], LIGHT[0], DEEP[1]] })
      s.team.forEach((mate, n) => stream(s, 0.24 + i * 0.05, 0.46, foe, mate, { count: 5, colors: LIGHT, size: 4, arc: 26 + n * 6, each: 0.34 }))
    })
    s.shake(0.1, 'big')
    // And everybody is under a wing
    const span2 = s.teamMid.w * (s.wide ? 0.62 : 0.56)
    for (const way of [-1, 1]) s.paint(HOME - 0.14, 0.3, (b, k) => wing(b, { x: s.teamMid.x + way * 14, y: mine }, span2 * ease.back(k), [mix(0.02, 0.05, k), mix(0.1, 0.24, k)], way, LIGHT, 0.94), 'back', true)
    s.burst(HOME, s.team, twinkle('feather', { count: 8, radius: 30, size: 2 }), LIGHT)
    s.flash(HOME, LIGHT[1], 0.24)
  },
})

// Who Woke Me Up? Knock once and it sleeps, knock twice and it does not
const KNOCKS = [0.52, 0.62]
const [OPENS, YAWNS] = [0.74, 1.24]
const helmetOf = (s: Kit) => {
  const size = s.wide ? 1.3 : 1.16
  const x = s.wide ? s.width / 2 + s.ahead * besides(s) * 22 : amid(s).x
  // Where it is narrow, the eye looks out between the two rows
  const feet = s.wide ? Math.max(s.teamMid.feet, s.foeMid.feet) - 10 : (Math.min(s.teamMid.feet, s.foeMid.feet) + Math.max(s.teamMid.top, s.foeMid.top)) / 2 + 60 * size
  return { x, feet, size, eye: { x, y: feet - 60 * size } }
}
function helmet(b: Brush, s: Kit, up: number, frame: number, more: { x?: number; tall?: number } = {}) {
  const { x, feet, size } = helmetOf(s)
  above(b, feet, () => b.thing('bigHelmet', { x: x + (more.x ?? 0), y: feet + (1 - up) * 130 * size, size, foot: true, frame, tall: more.tall ?? 1 }))
}

const whoWokeMeUp = scene({
  rise: 850, strike: 150, move: 'still', dark: 0.56, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const { x, feet, eye } = helmetOf(s)
    s.paint(0, 0.85, (b, _, t) => helmet(b, s, ease.out(span(t, 0, 0.26)), t < KNOCKS[1]! ? 0 : t < OPENS ? 1 : 2, { x: wobble(t, KNOCKS, 60, 14) * 3, tall: t < KNOCKS[0]! ? 1 + Math.sin(t * 9) * 0.018 : 1 }), 'back', 'phase')
    puffs(s, 0.04, { x, y: feet + 3 }, { count: 12, wide: 90, size: 9, layer: 'back' })
    s.paint(0.16, KNOCKS[0]! - 0.16, (b, _, t) => snore(b, { x: eye.x + 30, y: eye.y + 6 }, 1, t, { size: 7, every: 0.18 }))
    KNOCKS.forEach((at, i) => {
      const spot = { x: eye.x + (i ? 20 : -14), y: eye.y + (i ? -8 : 10) }
      s.paint(at, 0.16, (b, k) => range(7).forEach((n) => {
        const angle = (n / 7) * Math.PI * 2 + i
        const point = (far: number) => ({ x: spot.x + Math.cos(angle) * far, y: spot.y + Math.sin(angle) * far })
        b.stroke([point(4 + k * 8), point(12 + k * 12)], '#fffbe0', 3, 1, 1 - k * 0.6)
      }))
      s.shake(at)
    })
    s.shake(OPENS)
  },
  onStrike: (s) => {
    const { feet, eye } = helmetOf(s)
    s.shake(0.04, 'big')
    s.flash(0.04, '#ffd05a', 0.4)
    s.paint(0, 1, (b, _, t) => helmet(b, s, 1, t < YAWNS - 0.16 ? 3 : t < YAWNS ? 4 : 0, { x: Math.sin(t * 70) * 3 * Math.exp(-t * 6), tall: 1 + Math.exp(-t * 8) * 0.05 }), 'back', true)
    tone(s, 0.03, eye, { rings: 4, reach: s.width * 0.42, gap: 0.08, lasts: 0.5, color: '#fff0b8', thick: 5 })
    if (s.wide) breaker(s, 0.02, 0.8, { x: (k) => mix(eye.x - s.ahead * 20, s.foeMid.x + s.ahead * (s.foeMid.w * 0.5 + 50), ease.out(k)), high: (k) => 78 * Math.sin(Math.min(1, k * 1.5 + 0.22) * Math.PI * 0.72) * (1 - ease.in(span(k, 0.6, 1))), feet: s.foeMid.feet + 4 })
    else s.paint(0.02, 0.5, (b, k) => range(3).forEach((i) => { const y = mix(eye.y - 20, s.foeMid.feet - 20, ease.out(k)); b.poly([...range(20).map((n) => ({ x: (n / 19) * s.width, y: y + i * 8 + Math.sin(n * 0.9 + k * 12 + i) * 5 - Math.sin((n / 19) * Math.PI) * 22 })), { x: s.width * 0.6, y: eye.y }, { x: s.width * 0.4, y: eye.y }], WATER[i === 0 ? 1 : i === 1 ? 0 : 2], 0.86 * (1 - span(k, 0.6, 1)))}))
    // Air for everybody
    s.team.forEach((mate, i) => s.paint(0.45 + i * 0.09, 0.3, (b, k, t) => {
      const big = Math.max(mate.w, mate.h) * 0.62 * ease.back(k)
      const [x, y] = [mate.x, mate.y + Math.sin(t * 3 + i) * 1.5]
      b.disc(x, y, big, '#8fd0ee', 0.16)
      b.hoop(x, y, big, '#dff3ff', 2, 0.9, 1 + Math.sin(t * 7 + i) * 0.02)
      b.stroke([{ x: x - big * 0.66, y: y - big * 0.3 }, { x: x - big * 0.52, y: y - big * 0.52 }, { x: x - big * 0.3, y: y - big * 0.68 }], '#ffffff', 3, 2)
      b.rect(x + big * 0.5, y + big * 0.44, 3, 3, '#ffffff')
    }, 'front', true))
    range(22).forEach((i) => s.paint(0.4 + luck(i) * 0.7, 0.8, (b, k) => b.hoop(mix(eye.x, s.teamMid.x, 0.3 + luck(i + 3)) + Math.sin(k * 9 + i) * 5, feet - k * 100 - luck(i + 5) * 20, 2 + luck(i + 7) * 5, '#dff3ff', 1, 1 - k)))
    s.paint(YAWNS, 1, (b, _, t) => snore(b, { x: eye.x + 30, y: eye.y + 6 }, 1, t + 0.2, { size: 7, every: 0.2 }), 'front', true)
  },
  onHit: (s, foe) => {
    splash(s, 0, { ...foe, feet: foe.feet + 3 }, { wide: foe.w * 0.85, tall: 64, colors: [WATER[0], WATER[1], WATER[2]] })
    shock(s, 0, foe, { reach: 60, color: WATER[1], rings: 1 })
    s.shake(0)
  },
})

export const STAIR_ARRIVALS: Record<string, UltimateScene> = { oneLongBrrr, asItShouldHaveGone, whoWokeMeUp, ...EVERYONE_TO_BED }
