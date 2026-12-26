import type { Point } from '../../elements'
import { dome, geyser, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, luck, mix, range, span, type Kit } from '../kit'
import { shock, sky, smoke } from '../pieces'
import { scene, type UltimateScene } from '../scene'

const PANE = ['#ffb44a', '#ffe27a', '#fff6cf'] as const
const ARM = ['#4c83cf', '#ffd2ac', '#23366f'] as const
const RAIN = ['#9fb8e8', '#5f7fc0'] as const
const [RISE, STRIKE] = [1.06, 0.9]
const HELP = 0.84

// Three hops, and it is a house
const HOPS = [[0.05, 0.4], [0.21, 0.68], [0.39, 1]] as const
const [UPSTAIRS, STOVE] = [0.58, 0.68]
const TALL = 138
// Its door stands between two of them
function innOf({ team, teamMid, wide, width, ahead }: Kit) {
  const places = team.map(({ x }) => x).sort((a, b) => (b - a) * ahead)
  const x = places.length > 1 ? (places[0]! + places[1]!) / 2 : teamMid.x - ahead * 40
  return { x: Math.max(48, Math.min(width - 48, x)), feet: Math.max(TALL + 4, teamMid.feet - (wide ? 22 : 30)) }
}

function grown(t: number) {
  const hop = HOPS.filter(([at]) => t >= at).length - 1
  if (hop < 0) return { size: 0, squash: 0 }
  const [at, size] = HOPS[hop]!
  const k = span(t, at, at + 0.15)
  return { size: mix(HOPS[hop - 1]?.[1] ?? 0, size, ease.back(k)), squash: Math.sin(k * Math.PI) * 0.14 }
}

// It only rains where nobody has a chair
function rain(s: Kit, b: Brush, t: number, heavy: number) {
  const [low, high] = [s.foeMid.feet + 14, s.foeMid.feet + 60]
  const near = s.wide ? s.foeMid.x - s.ahead * (s.foeMid.w / 2 + 26) : 0
  const [from, to] = s.wide ? (s.ahead > 0 ? [near, s.width] : [0, near]) : [0, s.width]
  range(Math.round((to - from) / 3.4)).forEach((i) => {
    const x = from + luck(i) * (to - from)
    const y = ((luck(i + 40) + t * (2.1 + luck(i + 9) * 0.7)) % 1) * high - 30
    if (y < low - luck(i + 3) * 22) b.stroke([{ x, y }, { x: x - 3, y: y + 15 }], RAIN[i % 2]!, 1 + (i % 3 ? 0 : 1), 1, 0.75 * heavy)
  })
  range(12).forEach((i) => {
    const k = (t * 2.4 + luck(i + 60)) % 1
    b.hoop(from + luck(i + 20 + Math.floor(t * 2.4 + luck(i + 60))) * (to - from), low - luck(i + 70) * 16, 2 + k * 7, RAIN[0], 1, 0.7 * (1 - k) * heavy, 0.34)
  })
}

// Queue here, please
const LINKS = 14
function ropeAt({ x, feet, w }: Body, k: number) {
  const [half, drop] = [Math.max(38, w / 2 + 8), (1 - ease.in(k)) * -110]
  const [first, last] = [-1, 1].map((way) => ({ x: x + way * half, y: feet + 9 + drop })) as [Point, Point]
  return { posts: [first, last], line: range(LINKS + 1).map((i) => { const at = between(first, last, i / LINKS); return { x: at.x, y: at.y - 19 + Math.sin((i / LINKS) * Math.PI) * 10 } }) }
}
function sign(b: Brush, foes: Body, k: number, t: number) {
  const hook = ropeAt(foes, k).line[LINKS / 2]!
  const swing = Math.sin(t * 8) * 0.07 * Math.exp(-t * 1.8)
  b.thing('waitSign', { x: hook.x - swing * 120, y: hook.y + 25, turn: swing })
}
function rope(b: Brush, foes: Body, k: number) {
  const { posts, line } = ropeAt(foes, k)
  b.stroke(line, '#5c1226', 5)
  b.stroke(line, '#d9465a', 3)
  for (const { x: at, y } of posts) {
    b.disc(at, y, 7, '#7a4a18', 1, 0.4)
    b.disc(at, y - 1, 6, '#f4bf4b', 1, 0.36)
    b.rect(at - 2, y - 24, 4, 23, '#7a4a18')
    b.rect(at - 1, y - 24, 2, 23, '#f4bf4b')
    b.disc(at, y - 26, 3, '#fff0b8')
  }
}

// One long arm from the door, and it never spills
function serve(b: Brush, door: Point, seat: Point, t: number, seed: number) {
  const out = ease.out(span(t, 0, 0.3)) * (1 - ease.in(span(t, 0.4, 0.62)))
  const path = range(15).map((i) => {
    const share = (i / 14) * out
    const spot = between(door, seat, share, 26)
    return { x: spot.x + Math.sin(share * 6 + seed) * 7 * Math.sin(share * Math.PI), y: spot.y - 4 }
  })
  const hand = path.at(-1)!
  if (out > 0.03) {
    b.stroke(path, ARM[2], 11, 6)
    b.stroke(path, ARM[0], 9, 4)
    path.forEach(({ x, y }, i) => i % 2 && b.disc(x, y + 2, Math.max(1, 2.6 - i * 0.12), ARM[1]))
  }
  const put = t >= 0.3
  const at = put ? seat : { x: hand.x, y: hand.y + 6 }
  b.thing('soupBowl', { ...at, foot: true, frame: 1, tall: put ? 1 - 0.18 * Math.sin(span(t, 0.3, 0.42) * Math.PI) : 1 })
  if (put) range(2).forEach((n) => b.stroke(range(7).map((i) => ({ x: at.x + (n * 2 - 1) * 4 + Math.sin(i * 0.9 - t * 8 + n + seed) * 3, y: at.y - 16 - i * 5 * ease.out(span(t, 0.3, 0.7)) })), PANE[2], 3, 1, 0.7))
}

export const ROOM: Record<string, UltimateScene> = {
  // Laid for eleven, and one more fits
  roomForEveryone: scene({
    rise: RISE * 1000, strike: STRIKE * 1000, move: 'stand', dark: 0.42, shots: { rise: { on: 'all', zoom: 1.02 }, strike: { on: 'all', zoom: 1.03 } },
    onRise: (s) => {
      const { x, feet } = innOf(s)
      sky(s, 0, 0.35, '#141a40', 0.74)
      s.paint(0.06, 0.4, (b, k, t) => rain(s, b, t, k), 'back', true)
      s.paint(0, 0.4, (b, _, t) => {
        const { size, squash } = grown(t)
        if (!size) return
        const lights = t < UPSTAIRS ? 0 : t < STOVE ? 1 : t < RISE + 0.04 ? 2 : 3
        const nudge = Math.sin(span(t, RISE, RISE + 0.16) * Math.PI) * 0.04
        if (lights) b.glow(x, feet - 66, 44 + lights * 9, PANE[0], 0.05 * lights)
        b.thing('caskInn', { x, y: feet, foot: true, frame: lights, flip: s.ahead < 0, tall: size - squash + nudge, wide: size + squash - nudge })
      }, 'floor', true)
      // The stove is lit
      s.paint(STOVE, 0.3, (b, k, t) => range(5).forEach((i) => {
        const up = (t * 0.5 + i / 5) % 1
        const spout = { x: x - (s.ahead < 0 ? -1 : 1) * 28, y: feet - TALL }
        b.disc(spout.x + Math.sin(up * 5 + i) * 5 - s.ahead * up * 16, spout.y - up * 46, 3 + up * 8, i % 2 ? '#8f96bf' : '#c9cde4', 0.6 * k * (1 - up))
      }), 'floor', true)
      HOPS.forEach(([at], i) => smoke(s, at + 0.1, { x, y: feet }, { count: 5 + i * 3, reach: 26 + i * 18, size: 6 + i * 3, lasts: 0.4, rise: 6, colors: ['#e8cfa8', '#b08a68', '#6d5058'], layer: 'floor' }))
      s.shake(HOPS[2][0] + 0.1)
    },
    onStrike: (s) => {
      const { x, feet } = innOf(s)
      const door = { x, y: feet - 28 }
      // Everything this light touches is indoors
      s.paint(0, 0.24, (b, k) => {
        const [half, low] = [mix(14, s.teamMid.w / 2 + 16, ease.out(k)), mix(feet, s.teamMid.feet + 12, ease.out(k))]
        b.poly([{ x: x - 13, y: feet - 2 }, { x: x + 13, y: feet - 2 }, { x: s.teamMid.x + half, y: low }, { x: s.teamMid.x - half, y: low }], PANE[0], 0.34)
        b.disc(s.teamMid.x, s.teamMid.feet + 6, half, PANE[1], 0.3, 0.2)
      }, 'floor', true)
      s.team.forEach((mate, i) => s.paint(0.06 + i * 0.09, 0.62, (b, _, t) => serve(b, door, { x: mate.x + s.ahead * mate.w * 0.24, y: mate.feet + 5 }, t, i), 'front', true))

      // Never in front of a face or a name
      s.paint(0.4, 0.22, (b, k, t) => sign(b, s.foeMid, k, t), s.wide && s.ahead > 0 ? 'front' : 'back', true)
      s.paint(0.4, 0.22, (b, k) => rope(b, s.foeMid, k), 'front', true)
      smoke(s, 0.61, { x: s.foeMid.x, y: s.foeMid.feet + 8 }, { count: 8, reach: s.foeMid.w / 2 + 14, size: 7, lasts: 0.36, rise: 5, colors: ['#c9cde4', '#8f96bf', '#5a6488'] })
      s.shake(0.62)

      s.burst(HELP, s.team, [geyser('plus', { count: 9 }), dome('orb', { count: 16 }), twinkle('star', { count: 6 })], PANE)
      shock(s, HELP, s.teamMid, { reach: s.teamMid.w * 0.8, rings: 3, color: PANE[1] })
      s.flash(HELP, PANE[1], 0.2)
    },
  }),
}
