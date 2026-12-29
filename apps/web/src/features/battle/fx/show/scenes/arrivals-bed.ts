import type { Point } from '../../elements'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { ease, luck, mix, range, span, type Kit } from '../kit'
import { sky, starfield } from '../pieces'
import { scene, type UltimateScene } from '../scene'
import { snore, wobble } from './arrival-pieces'
import { puffs } from './land-kit'

// Everyone to Bed: one bed, enough blanket for all, and no arguing
const PATCHES = ['#2f7f8c', '#8f7fd0', '#f0dcc0', '#c65b7c', '#3f5fa8', '#e8b04a', '#5aa39a'] as const
const PILLOWS = [0, 0.17, 0.34]
const [LANDS, CLICK] = [0.28, 0.92]
const SWISH = 0.5
const [ROWS, STEP] = [4, 9]

interface Bed { left: number; right: number; feet: number; high: (x: number) => number }
const chinOf = (mate: Body) => mate.top + mate.h * 0.46
function bedOf(s: Kit): Bed {
  const half = Math.min(s.width / 2 - 2, s.teamMid.w / 2 + 12)
  const mid = Math.max(half + 2, Math.min(s.width - half - 2, s.teamMid.x))
  const feet = Math.max(...s.team.map((mate) => mate.feet)) + 2
  // Over every shoulder, down between them
  const high = (x: number) => Math.min(feet - 24, ...s.team.map((mate) => chinOf(mate) + ((x - mate.x) / (mate.w * 0.62)) ** 2 * 15))
  return { left: mid - half, right: mid + half, feet, high }
}
const MOTIFS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[-1, -4, 2, 8], [-4, -1, 8, 2]],
  [[-3, -4, 3, 2], [-4, -2, 3, 4], [-3, 2, 5, 2], [0, -4, 1, 1]],
  [[-4, -3, 2, 2], [2, -3, 2, 2], [-4, 2, 2, 2], [2, 2, 2, 2]],
]
// One piece of cloth, patch by patch. Down 1 lies on them
function quilt(b: Brush, bed: Bed, down: number, t: number) {
  const { left, right, feet, high } = bed
  const columns = Math.max(4, Math.round((right - left) / 27))
  const air = 1 - down
  const at = (u: number, v: number): Point => {
    const x = mix(left, right, u)
    const lies = mix(high(x), feet + Math.sin(u * 21) * 1.5, v) + Math.sin(u * 17 + v * 3) * 1.6 * (1 - v)
    const flies = -96 + v * 66 - Math.sin(u * Math.PI) * 24 + Math.sin(u * 8 + v * 2 + t * 13) * 9
    return { x: x + Math.sin(v * 3 + t * 10 + u * 5) * 6 * air + (u - 0.5) * 30 * air, y: mix(lies, flies, air) }
  }
  const seam = (from: Point, to: Point) => range(3).map((i) => ({ x: mix(from.x, to.x, i / 2), y: mix(from.y, to.y, i / 2) }))
  range(columns).forEach((i) => range(ROWS).forEach((j) => {
    const [u0, u1, v0, v1] = [i / columns, (i + 1) / columns, j / ROWS, (j + 1) / ROWS]
    const top = range(4).map((n) => at(mix(u0, u1, n / 3), v0))
    const low = range(4).map((n) => at(mix(u1, u0, n / 3), v1))
    const color = PATCHES[(i * 3 + j * 5) % PATCHES.length]!
    b.poly([...top, ...low], color)
    b.stroke([top[0]!, top[3]!], '#fff6e6', 1, 1, 0.5)
    b.stroke(seam(top[0]!, low[3]!), '#fff6e6', 1, 1, 0.5)
    const mid = at((u0 + u1) / 2, (v0 + v1) / 2)
    if ((i + j) % 2) for (const [x, y, w, h] of MOTIFS[(i + j * 2) % MOTIFS.length]!) b.rect(mid.x + x, mid.y + y, w, h, '#fff6e6', 0.8)
  }))
  // Turned over at the chin
  const edge = range(Math.round((right - left) / STEP) + 1).map((i) => at((i * STEP) / (right - left), 0))
  b.stroke(edge.map(({ x, y }) => ({ x, y: y + 3 })), '#c9c4ea', 7)
  b.stroke(edge.map(({ x, y }) => ({ x, y: y + 1 })), '#fffaf0', 5)
  b.stroke([at(0, 0), at(0, 0.5), at(0, 1)], '#1d3a52', 2)
  b.stroke([at(1, 0), at(1, 0.5), at(1, 1)], '#1d3a52', 2)
  b.stroke(range(13).map((i) => at(i / 12, 1)), '#1d3a52', 2)
}

const everyoneToBed = scene({
  rise: 900, strike: 280, move: 'still', dark: 0.42, shots: { rise: { on: 'all', zoom: 1 }, strike: { on: 'all', zoom: 1 } },
  onRise: (s) => {
    const bed = bedOf(s)
    const board = { y: Math.min(...s.team.map((mate) => mate.top)) + 26 }
    const tiles = Math.ceil((bed.right - bed.left) / 58)
    const wide = (bed.right - bed.left) / (tiles * 58)
    s.paint(0, 0.14, (b, k) => {
      const rises = (1 - ease.back(k)) * 90
      range(tiles).forEach((i) => b.thing('headboard', { x: bed.left + (i + 0.5) * 58 * wide, y: board.y + rises, wide, tall: 1.06 }))
      for (const x of [bed.left, bed.right]) b.thing('bedpost', { x, y: bed.feet + 3 + rises, foot: true, tall: (bed.feet - board.y + 48) / 104 })
    }, 'back', true)
    s.team.forEach((mate, i) => {
      const at = PILLOWS[i % 3]!
      s.paint(at, 0.12, (b, _, t) => {
        const give = Math.exp(-t * 9) * Math.cos(t * 30) * 0.24
        b.thing('pillow', { x: mate.x, y: mate.top + mate.h * 0.3 - (1 - ease.in(Math.min(1, t / 0.07))) * 40, size: Math.max(1.4, mate.w / 34), wide: 1 + give, tall: 1 - give })
      }, 'back', true)
      s.paint(at + 0.06, 0.7, (b, k) => range(5).forEach((n) => b.rect(mate.x + (luck(n + i * 5) - 0.5) * mate.w * 1.5 + Math.sin(k * 9 + n) * 4, mate.top + mate.h * 0.2 - Math.sin(k * 2.4) * 22 + k * 30, 4, 2, '#f3f0ff', 1 - k)))
    })
    s.paint(SWISH, 0.4, (b, k, t) => quilt(b, bed, ease.out(k) * 0.32, t), 'front', 'phase')
    lamp(s, 0, 9, 'phase')
  },
  onStrike: (s) => {
    const bed = bedOf(s)
    s.paint(0, 1, (b, _, t) => {
      const down = t < LANDS ? 0.32 + ease.in(t / LANDS) * 0.68 : 1 - Math.max(0, wobble(t, [LANDS], 20, 9)) * 0.05
      quilt(b, bed, down, t)
    }, 'front', true)
    puffs(s, LANDS, { x: s.teamMid.x, y: bed.feet + 3 }, { count: 14, wide: (bed.right - bed.left) * 0.56, size: 8, colors: ['#ffffff', '#dcd8f4', '#a9a4d4'] })
    s.shake(LANDS)
    lamp(s, 0, CLICK, true)
    // Click
    sky(s, CLICK, 0.08, '#0b1030', 0.62)
    starfield(s, CLICK, { count: 46, color: '#dff3ff' })
    s.foes.forEach((foe, i) => {
      const at = 0.86 + i * 0.09
      const head = { x: foe.x + (i % 2 ? 3 : -3), y: foe.top + 12 }
      s.paint(at - 0.3, 0.3, (b, k, t) => {
        const falls = Math.min(1, t / 0.3)
        const slips = ease.both(span(t, 0.44, 0.6)) * 9 + ease.both(span(t, 0.7, 0.9)) * 7
        b.thing('nightcap', { x: head.x + Math.sin(falls * 8) * 9 * (1 - falls), y: mix(-24, head.y, ease.in(falls)) + slips, foot: true, size: Math.max(0.9, foe.w / 54), turn: Math.sin(falls * 8) * 0.08 * (1 - k), flip: i % 2 > 0 })
      }, 'front', true)
      s.paint(at + 0.16, 1, (b, _, t) => snore(b, { x: foe.x + foe.w * 0.42, y: foe.top + 10 }, 1, t + i * 0.1, { count: 2, size: 4, every: 0.34 }), 'front', true)
    })
  },
})
// Beside the bed, where one arm can reach it
function lamp(s: Kit, from: number, off: number, stays: true | 'phase') {
  const bed = bedOf(s)
  const x = s.ahead > 0 ? Math.min(s.width - 18, bed.right + (s.wide ? 16 : -12)) : Math.max(18, bed.left - (s.wide ? 16 : -12))
  const feet = s.wide ? bed.feet - 8 : bed.feet - 60
  s.paint(from, 1, (b, _, t) => {
    const on = t < off
    if (on) for (const [far, alpha] of [[70, 0.12], [42, 0.18]] as const) b.glow(x, feet - 50, far, '#ffd98a', alpha)
    b.thing('bedLamp', { x, y: feet, size: 1.5, foot: true, frame: on ? 1 : 0 })
  }, 'back', stays)
}

export const EVERYONE_TO_BED: Record<string, UltimateScene> = { everyoneToBed }
