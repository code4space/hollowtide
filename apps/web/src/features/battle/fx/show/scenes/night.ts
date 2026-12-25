import { F } from '../../../../../life/frames'
import type { Point } from '../../elements'
import { drift, geyser, rose, slash, spiral, twinkle } from '../../parts'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { sea, shock, sky, smoke, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { LIGHT } from './night-2'
import { SPARK } from './night-3'
import { HUNT } from './night-4'
import { darkness, explosion, eyes, flame, inside } from './night-pieces'

const EMBER = ['#ff7a2a', '#ffd84a', '#c4321a'] as const
const SCRAPS = ['#ff6fa6', '#ffd84a', '#6fd9c0', '#7fb2ff', '#c3a8ff', '#ff9a4a'] as const

const middleOfStage = (s: Kit): Body => (s.cast.wide ? { ...s.me, x: s.width / 2, feet: mix(s.teamMid.feet, s.foeMid.feet, 0.5) + 4 } : { ...s.me, x: s.width * 0.36, feet: mix(s.teamMid.top, s.foeMid.feet, 0.5) + 14 })

// The dark, cut open along one line and drawn apart
function tornOpen(s: Kit, from: number, a: Point, z: Point) {
  s.paint(from, 0.2, (b, k) => {
    const gap = 2 + ease.in(k) * s.height
    b.poly([{ x: 0, y: 0 }, { x: s.width, y: 0 }, { x: s.width, y: z.y - gap }, { x: 0, y: a.y - gap }], '#07050f')
    b.poly([{ x: 0, y: a.y + gap }, { x: s.width, y: z.y + gap }, { x: s.width, y: s.height }, { x: 0, y: s.height }], '#07050f')
  })
  s.paint(from - 0.07, 0.24, (b, k) => {
    const [head, tail] = [ease.out(span(k, 0, 0.35)), ease.in(span(k, 0.35, 1))]
    const [near, far] = [between(a, z, tail), between(a, z, head)]
    b.ray(near, far, 1, 9 * (1 - tail), '#ff7a2a', 1)
    b.ray(near, far, 0, 5 * (1 - tail), '#ffd84a', 1)
    b.ray(near, far, 0, 2, '#ffffff', 1)
  })
}

export const DARK: Record<string, UltimateScene> = {
  // Something puts out the only light, and two eyes come closer
  lightsOut: scene({
    rise: 1000, strike: 640, move: 'vanish', dark: 0.62, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'target', zoom: 1.2 } },
    onRise: (s) => {
      const { x, feet } = middleOfStage(s)
      s.paint(0, 0.6, (b, k, t) => {
        const tall = 52 * ease.back(span(k, 0, 0.34))
        b.glow(x, feet - 26, 40 + tall + Math.sin(t * 23) * 3, '#ff9a4a', 0.26 * span(k, 0, 0.3))
        b.disc(x, feet, 12, '#3a2430', 1, 0.3)
        flame(b, { x, y: feet }, tall, t)
      }, 'back')
      s.thing('snuffer', 0.26, 0.52, (_, t) => {
        const down = span(t, 0, 0.34)
        return { x, y: mix(-8, feet + 6, ease.in(down)), foot: true, turn: Math.sin(t * 9) * 0.012 * (1 - down) }
      })
      s.shake(0.6)
      s.paint(0.6, 0.5, (b, k) => darkness(b, mix(0.55, 1, span(k, 0.16, 0.34)) * span(k, 0, 0.06)))
      s.paint(0.84, 0.26, (b, k) => eyes(b, { x: s.me.x, y: s.me.top + 22 }, 9, { open: ease.back(span(k, 0, 0.5)) }))
    },
    onStrike: (s) => {
      const { me, target } = s
      s.paint(0, 0.44, (b) => darkness(b, 1))
      const halfway = between({ x: me.x, y: me.top + 22 }, { x: target.x, y: target.top + 20 }, 0.52, 14)
      const blink = (k: number) => Math.min(ease.out(span(k, 0, 0.3)), 1 - span(k, 0.82, 1))
      s.paint(0, 0.06, (b, k) => eyes(b, { x: me.x, y: me.top + 22 }, 9, { open: 1 - k }))
      s.paint(0.09, 0.12, (b, k) => eyes(b, halfway, 20, { open: blink(k) }))
      s.paint(0.23, 0.22, (b, k) => eyes(b, { x: inside(s, target.x, 92), y: s.height * 0.42 }, 56 + k * 8, { open: ease.out(span(k, 0, 0.24)) * (1 - span(k, 0.9, 1) * 0.5) }))
      const rise = s.ahead * s.height * 0.34
      const line = (at: number) => target.y - ((at - target.x) / s.width) * rise * 2
      tornOpen(s, 0.46, s.ahead > 0 ? { x: 0, y: line(0) } : { x: s.width, y: line(s.width) }, s.ahead > 0 ? { x: s.width, y: line(s.width) } : { x: 0, y: line(0) })
      s.flash(0.58, '#ff9a4a', 0.34)
      s.shake(0.46, 'big')
      s.burst(0.48, s.foes, geyser('flame', { count: 14, size: 1 }), EMBER)
    },
    onHit: (s, at) => s.burst(0, at, [slash(1, { size: 5 }), rose('flame', 5, { count: 26, radius: 56 })], EMBER),
  }),

  // Both flames are in a hurry, and they meet right above its head
  burnItAll: scene({
    rise: 1040, strike: 480, move: 'charge', dark: 0.6, shots: { rise: { on: 'caster', zoom: 1.08 }, strike: { on: 'target', zoom: 1.12 } },
    onRise: (s) => {
      const { me } = s
      const half = 66
      const [x, y] = [inside(s, me.x, half + 10), Math.max(36, me.top - 8)]
      const burnt = (t: number) => ease.in(span(t, 0.3, 0.86))
      const ends = (t: number) => [mix(x - half, me.x, burnt(t)), mix(x + half, me.x, burnt(t))] as const
      s.paint(0, 0.88, (b, _, t) => {
        const [left, right] = ends(t)
        b.ctx.save()
        b.ctx.beginPath()
        b.ctx.rect(Math.round(left) - (t < 0.3 ? 9 : 0), 0, Math.round(right - left) + (t < 0.3 ? 18 : 0), s.height)
        b.ctx.clip()
        b.thing('candle', { x, y: mix(-20, y, ease.back(span(t, 0, 0.26))) })
        b.ctx.restore()
      })
      s.paint(0.22, 0.66, (b, k, t) => ends(t + 0.22).forEach((at, i) => {
        const lean = (i ? 1 : -1) * 0.5 * span(k, 0.1, 0.4)
        b.glow(at, y - 6, 20 + k * 14, '#ff9a4a', 0.4)
        flame(b, { x: at, y: y + 5 }, (14 + k * 24) * ease.back(span(k, 0, 0.2)), t, { lean, seed: i * 2 })
        range(5).forEach((spark) => b.rect(at + (i ? 1 : -1) * luck(spark + Math.floor(t * 14)) * 22, y - luck(spark * 3 + Math.floor(t * 14)) * 22, 2, 2, EMBER[spark % 2]!))
      }))
      // One flame now, and it falls into the keeper
      s.paint(0.86, 0.12, (b, k, t) => flame(b, { x: me.x, y: mix(y + 6, me.feet, ease.in(k)) }, 52, t, { colors: ['#ffd84a', '#fffbe0', '#ffffff'] }))
      s.paint(0.94, 0.14, (b, k, t) => { b.glow(me.x, me.y, 46 + k * 20, '#ffd84a', 0.5); flame(b, { x: me.x, y: me.feet + 2 }, 60 + k * 24, t) }, 'back')
      s.shake(0.94)
    },
    onStrike: (s) => {
      const { me, target } = s
      s.paint(0, 0.2, (b, k) => {
        const [head, tail] = [between(me, target, ease.in(span(k, 0, 0.8))), between(me, target, ease.in(span(k, 0.3, 1)))]
        b.ray(tail, head, 2, 26, '#ff7a2a', 0.9)
        b.ray(tail, head, 1, 16, '#ffd84a', 0.9)
        b.ray(tail, head, 0, 7, '#fffbe0', 1)
      }, 'back')
      const heart = { x: target.x, y: target.y + 4 }
      s.paint(0.17, 0.06, (b) => b.wash('#fffbe0', 0.85))
      explosion(s, 0.18, heart, { reach: Math.min(116, s.height * 0.72), lasts: 0.5 })
      shock(s, 0.2, target, { reach: 210, rings: 3, color: '#ffd84a', lasts: 0.55 })
      s.shake(0.18, 'big')
      s.flash(0.2, '#ff9a4a', 0.45)
      s.burst(0.22, heart, [geyser('rock', { count: 24, size: 1, life: 0.8 }), rose('flame', 7, { count: 46, radius: 100 })], ['#ffd84a', '#ff7a2a', '#4a1c2e'])
      smoke(s, 0.5, { x: target.x, y: target.top + 10 }, { count: 9, reach: 46, size: 17, colors: ['#8a6a78', '#5d4658', '#3a2a3e'], lasts: 0.9, rise: 60, layer: 'back' })
    },
    onHit: (s, at) => { s.burst(0, at, rose('flame', 6, { radius: 60 }), EMBER); smoke(s, 0.1, at, { count: 6, reach: 26, size: 9, colors: ['#8a6a78', '#5d4658', '#3a2a3e'], lasts: 0.6 }) },
  }),

  // It eats the sky, and that does not agree with it
  bottomless: scene({
    rise: 1100, strike: 760, move: 'hiccup', dark: 0.6, shots: { rise: { on: 'all', zoom: 1.03 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      // Never hidden by the swelling eater
      const aside = Math.max(100, Math.abs(s.width / 2 - s.me.x) * 0.7)
      const hole = { x: s.cast.wide ? s.me.x + s.ahead * aside : s.width / 2, y: 40 }
      const throat = { x: s.me.x, y: s.me.top + 6 }
      const place = (t: number) => between(hole, throat, ease.in(span(t, 0.84, 1.08)))
      const wide = (t: number) => ease.back(span(t, 0, 0.3)) * (1 - ease.in(span(t, 0.84, 1.08))) * 74
      sky(s, 0, 0.4, '#1b1433', 0.5)
      s.paint(0, 1.1, (b, _, t) => {
        const { x, y } = place(t)
        const reach = wide(t)
        if (reach < 2) return
        b.disc(x, y, reach + 7, '#c3a8ff', 1, 0.42)
        b.disc(x, y, reach + 3, '#5b3fae', 1, 0.42)
        b.disc(x, y, reach, '#0b0719', 1, 0.42)
        range(3).forEach((arm) => b.stroke(range(9).map((i) => {
          const angle = (arm / 3 + i * 0.09 - t * 1.4) * Math.PI * 2
          return { x: x + Math.cos(angle) * reach * (1 - i / 9), y: y + Math.sin(angle) * reach * 0.42 * (1 - i / 9) }
        }), '#6a4fb8', 4, 1))
        range(12).forEach((i) => b.rect(x + (luck(i) - 0.5) * reach * 1.4, y + (luck(i + 20) - 0.5) * reach * 0.5, 1 + (i % 2), 1 + (i % 2), '#fff6cf'))
      }, 'back')
      // Whatever is loose goes in
      range(70).forEach((i) => s.paint(0.16 + luck(i) * 0.5, 0.42, (b, k) => {
        const angle = luck(i + 9) * Math.PI * 2 + k * 2.6
        const far = (1 - ease.in(k)) * (90 + luck(i + 3) * 130)
        const size = 2 + (i % 3) * 2 * (1 - k)
        b.rect(hole.x + Math.cos(angle) * far, hole.y + Math.sin(angle) * far * 0.6 + (1 - k) * 34, size, size, SCRAPS[i % SCRAPS.length]!)
      }))
      const everybody = [...s.foes, ...s.team.filter(({ id }) => id !== s.me.id)]
      everybody.forEach((one, i) => range(2).forEach((again) => s.echo(0.24 + i * 0.05 + again * 0.16, 0.46, (k) => ({
        x: mix(one.x, hole.x, ease.in(k)), y: mix(one.feet, hole.y + 8, ease.in(k)), tall: 1 + Math.sin(k * Math.PI) * 0.7 - k * 0.6, wide: 1 - k * 0.8, alpha: 0.62 * span(k, 0, 0.2),
      }), { of: one, frame: F.hurt, tint: SCRAPS[(i + again) % SCRAPS.length] })))
    },
    onStrike: (s) => {
      const mouth = { x: s.me.x + s.ahead * 4, y: s.me.top - 6 }
      s.paint(0.06, 0.24, (b, k) => b.hoop(mouth.x, mouth.y - k * 12, 4 + k * 15, '#fff6cf', 2, 1 - k))
      s.shake(0.1)
      // Everybody's colours come back, head over heels
      const everybody = [...s.foes, ...s.team.filter(({ id }) => id !== s.me.id)]
      // Whoever stands high has little sky above
      const room = Math.min(1, mouth.y / 70)
      range(9).forEach((i) => {
        const foe = s.foes[i % s.foes.length]!
        const land = { x: foe.x + (luck(i + 2) - 0.5) * 30, y: foe.feet - 6 }
        s.echo(0.32 + i * 0.03, 0.36, (k) => ({
          ...between(mouth, land, k, (30 + luck(i) * 34) * room), turn: s.ahead * (k * 1.1 + luck(i + 7)), size: 1, wide: 0.45 + k * 0.5, tall: 0.45 + k * 0.5, alpha: 0.9 * (1 - span(k, 0.86, 1)),
        }), { of: everybody[i % everybody.length], frame: F.hurt, tint: SCRAPS[i % SCRAPS.length] })
      })
      range(90).forEach((i) => s.paint(0.32 + luck(i) * 0.26, 0.36, (b, k) => {
        const foe = s.foes[i % s.foes.length]!
        const spot = between(mouth, { x: foe.x + (luck(i + 5) - 0.5) * 66, y: foe.feet - luck(i + 8) * 50 }, ease.both(k), (26 + luck(i + 2) * 54) * room)
        const size = 2 + (i % 4)
        b.rect(spot.x, spot.y, size, size, SCRAPS[i % SCRAPS.length]!)
      }))
      s.shake(0.34, 'big')
      s.flash(0.6, '#c3a8ff', 0.2)
      s.burst(0.32, mouth, twinkle('star', { count: 10, radius: 24 }), SCRAPS)
    },
    onHit: (s, at) => s.burst(0, at, [rose('orb', 7, { count: 34, radius: 56 }), twinkle('star', { count: 8 })], SCRAPS),
  }),

  // Black water, lanterns, and one boat that is not empty
  playThemHome: scene({
    rise: 1100, strike: 980, move: 'sing', dark: 0.7, shots: { rise: { on: 'all', zoom: 1.04 }, strike: { on: 'all', zoom: 1.02 } },
    onRise: (s) => {
      const shore = s.teamMid.feet - 30
      sky(s, 0, 0.5, '#0e0b22', 0.66)
      starfield(s, 0.3, { count: 26, color: '#c3a8ff' })
      sea(s, 0.05, 0.5, (k) => mix(s.height + 4, shore, ease.out(k)), { colors: ['#191537', '#5a4f96', '#0c0920'], layer: 'floor', alpha: 0.97 })
      s.paint(0.4, 0.4, (b, k, t) => range(34).forEach((i) => {
        const [x, y] = [(luck(i) * s.width + t * (4 + (i % 5) * 3)) % s.width, shore + 9 + luck(i + 50) ** 1.4 * (s.height - shore)]
        const long = 5 + (y - shore) * 0.3 + Math.sin(t * 2 + i) * 4
        b.rect(x, y, long, 1, i % 4 ? '#3f3876' : '#8a78c8', k * 0.8)
      }), 'floor', true)
      const centre = teamCentre(s)
      const reach = s.cast.wide ? s.width * 0.34 : s.width * 0.42
      range(5).forEach((i) => {
        const home = { x: centre + ((i - 2) / 2) * reach + (luck(i) - 0.5) * 12, y: shore + 12 + (i % 2) * 9 }
        const from = home.x + (i < 2 ? -1 : 1) * 74
        s.paint(0.16 + i * 0.09, 1.7, (b, k, t) => {
          const [x, y] = [mix(from, home.x, ease.out(k)), home.y + Math.sin(t * 2.4 + i) * 1.4]
          const seen = span(t, 0, 0.5)
          b.glow(x, y - 24, 24 + Math.sin(t * 7 + i) * 2, '#ff9a4a', 0.3 * seen)
          range(5).forEach((row) => b.rect(x - 9 + row + Math.sin(t * 5 + row) * 3, y + 2 + row * 3, 18 - row * 2, 1, '#ffd98a', 0.6 * seen))
          b.thing('lanternBoat', { x, y: y + 4, foot: true, alpha: seen, flip: i >= 2 })
        }, 'back', true)
      })
      s.burst(0.5, s.me, drift('note', { count: 6, size: 2 }), ['#c3a8ff', '#fff6cf'])
    },
    onStrike: (s) => {
      const shore = s.teamMid.feet - 30
      const pipes = 11
      const high = [34, 46, 58, 72, 84, 94, 84, 72, 58, 46, 34]
      range(pipes).forEach((i) => {
        const x = teamCentre(s) + (i - (pipes - 1) / 2) * 18
        const note = Math.abs(i - 5) * 0.05
        s.paint(note, 0.24, (b, k, t) => {
          const tall = Math.min(shore - 4, high[i]!) * ease.back(k)
          const loud = 0.5 + 0.2 * Math.sin(t * 9 - i)
          b.rect(x - 6, shore - tall, 12, tall + 8, '#8a78c8', loud * 0.7)
          b.rect(x - 4, shore - tall, 6, tall + 8, '#e3d4ff', loud * 0.8)
          b.rect(x - 3, shore - tall, 2, tall + 8, '#fff6cf', loud)
          b.rect(x - 4, shore - tall * 0.3, 8, 3, '#1b1433', 0.9)
        }, 'floor', true)
      })
      const friend = s.cast.fallen?.[0]
      const home = friend ?? s.teamMid
      if (friend) {
        const way = (k: number) => home.x + s.ahead * 84 * (1 - ease.out(k))
        s.paint(0, 0.8, (b, k, t) => {
          const [x, y] = [way(k), home.feet + 6 + Math.sin(t * 3) * 1.4]
          b.glow(x, y - 34, 40, '#ffd98a', 0.26 * span(k, 0, 0.3))
          b.thing('lanternBoat', { x, y, foot: true, size: 1, alpha: span(k, 0, 0.3) * (1 - span(k, 0.92, 1)) })
        })
        s.echo(0, 0.86, (k, t) => ({ x: way(k / 0.93 > 1 ? 1 : k / 0.93) - s.ahead * 2, y: home.feet - 9 + Math.sin(t * 3) * 1.4, alpha: 0.92 * span(k, 0, 0.3) }), { of: friend, frame: F.glad, view: 'front' })
      }
      s.paint(0.76, 0.34, (b, k) => {
        range(3).forEach((i) => b.ray({ x: home.x, y: -6 }, { x: home.x, y: home.feet }, (9 - i * 3) * (1 - k), (34 - i * 10) * (1 - k), i ? '#fff6cf' : '#c3a8ff', 0.4 * (1 - k)))
        b.disc(home.x, home.feet, 40 * ease.out(k), '#fff6cf', 0.6 * (1 - k), 0.26)
      })
      s.burst(0.5, s.team, drift('note', { count: 5, size: 2 }), ['#fff6cf', '#c3a8ff', '#ffd98a'])
      s.burst(0.78, home, [spiral('star', false, { count: 24 }), geyser('feather', { count: 14 })], ['#fff6cf', '#c3a8ff', '#ffd98a'])
      s.flash(0.78, '#e3d4ff', 0.3)
    },
  }),

}

const teamCentre = (s: Kit) => {
  const all = [...s.team, ...(s.cast.fallen ?? [])]
  return all.reduce((sum, { x }) => sum + x, 0) / all.length
}
// Dark, light and spark
export const NIGHT: Record<string, UltimateScene> = { ...DARK, ...HUNT, ...LIGHT, ...SPARK }
