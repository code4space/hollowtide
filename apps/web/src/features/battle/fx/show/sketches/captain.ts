import type { CommandId } from '@hollowtide/contracts'
import type { Point } from '../../elements'
import { rainfall, twinkle } from '../../parts'
import type { Brush } from '../brush'
import type { Body } from '../cast'
import { between, ease, mix, range, span, type Kit } from '../kit'
import { shine } from '../pieces'
import { GOLD, over, type Sketch } from './shared'

const CORAL = '#ff6a5c'
const BRASS = '#ad701f'

// The captain stands off stage, behind the team
const captainAt = (s: Kit): Point => ({ x: s.ahead > 0 ? 0 : s.width, y: s.wide || s.ahead > 0 ? s.height : 0 })
// Every order begins with the horn
function horn(s: Kit) {
  const { x, y } = captainAt(s)
  range(3).forEach((i) => s.paint(i * 0.06, 0.32, (b, k) => b.hoop(x, y, mix(12, s.width * 0.42, ease.out(k)), GOLD[0], 3, 0.7 * (1 - k))))
}

function heater(b: Brush, { x, y }: Point, big: number, alpha: number) {
  const shape = (size: number) => [{ x: x - 13 * size, y: y - 17 * size }, { x: x + 13 * size, y: y - 17 * size }, { x: x + 13 * size, y: y + 4 * size }, { x, y: y + 20 * size }, { x: x - 13 * size, y: y + 4 * size }]
  b.poly(shape(big), BRASS, alpha)
  b.poly(shape(big * 0.86), GOLD[0], alpha)
  b.poly(shape(big * 0.66), '#35508f', alpha)
  b.rect(x - 2 * big, y - 9 * big, 4 * big, 18 * big, '#ffffff', alpha)
  b.rect(x - 6 * big, y - 4 * big, 12 * big, 4 * big, '#ffffff', alpha)
}

function bell(b: Brush, at: Point, swing: number, alpha: number) {
  const turned = (x: number, y: number) => ({ x: at.x + x * Math.cos(swing) - y * Math.sin(swing), y: at.y + x * Math.sin(swing) + y * Math.cos(swing) })
  const tongue = turned(0, 38)
  b.disc(tongue.x, tongue.y, 5, BRASS, alpha)
  b.poly([turned(-6, 0), turned(6, 0), turned(13, 10), turned(15, 26), turned(23, 34), turned(-23, 34), turned(-15, 26), turned(-13, 10)], GOLD[0], alpha)
  b.poly([turned(-5, 3), turned(0, 3), turned(-6, 28), turned(-13, 28)], GOLD[1], alpha)
  b.stroke([turned(-23, 34), turned(23, 34)], BRASS, 4, 4, alpha)
}

function cross(b: Brush, { x, y }: Point, big: number, alpha: number) {
  for (const [size, color] of [[big + 3, '#1f5a3c'], [big, '#8df0a4']] as const) {
    b.rect(x - size, y - size / 3, size * 2, (size * 2) / 3, color, alpha)
    b.rect(x - size / 3, y - size, (size * 2) / 3, size * 2, color, alpha)
  }
}

const fadeOut = (k: number) => 1 - span(k, 0.7, 1)
const inFrontOf = (s: Kit, body: Body) => ({ x: body.x + s.ahead * (body.w / 2 + 4), y: body.y + 6 })

export const ORDERS: Record<CommandId, Sketch> = {
  press: (s) => {
    horn(s)
    s.team.forEach((mate, i) => range(3).forEach((j) => s.paint(0.12 + i * 0.03 + j * 0.07, 0.3, (b, k) => {
      const x = mate.x + s.ahead * mix(-34, 46, ease.out(k))
      const mark = [{ x: x - s.ahead * 14, y: mate.y - 17 }, { x, y: mate.y }, { x: x - s.ahead * 14, y: mate.y + 17 }]
      b.stroke(mark, CORAL, 7, 7, fadeOut(k))
      b.stroke(mark, '#ffe0c8', 2, 2, fadeOut(k))
    })))
  },
  brace: (s) => {
    horn(s)
    s.team.forEach((mate, i) => s.paint(0.12 + i * 0.06, 0.52, (b, k) => {
      const big = ease.back(span(k, 0, 0.35))
      if (big > 0.1) heater(b, inFrontOf(s, mate), big, fadeOut(k))
    }))
    s.shake(0.3)
  },
  mend: (s) => {
    horn(s)
    s.paint(0.1, 0.26, (b, k) => b.hoop(s.target.x, s.target.y, mix(62, 22, ease.both(k)), '#c9ffd6', 3, 0.9))
    s.paint(0.3, 0.36, (b, k) => cross(b, over(s.target, -6), 15 * ease.back(span(k, 0, 0.5)), fadeOut(k)))
    s.burst(0.3, s.target, twinkle('plus', { count: 10, size: 2 }), ['#8df0a4', '#ffffff', '#4fbf78'])
  },
  gap: (s) => {
    horn(s)
    s.foes.forEach((foe, i) => {
      s.paint(0.1 + i * 0.04, 0.24, (b, k) => b.stroke([s.me, between(s.me, foe, ease.out(k))], GOLD[1], 1, 3, 0.8))
      s.paint(0.24 + i * 0.04, 0.4, (b, k) => {
        const far = mix(36, 15, ease.out(span(k, 0, 0.5)))
        const diamond = [{ x: foe.x, y: foe.y - far }, { x: foe.x + far, y: foe.y }, { x: foe.x, y: foe.y + far }, { x: foe.x - far, y: foe.y }, { x: foe.x, y: foe.y - far }]
        b.stroke(diamond, GOLD[0], 4, 4, fadeOut(k))
        b.disc(foe.x, foe.y, 3, '#ffffff', fadeOut(k))
      })
    })
    s.burst(0.1, over(s.me, -14), twinkle('star', { count: 6, size: 2 }), GOLD)
  },
  toll: (s) => {
    horn(s)
    const at = { x: s.target.x, y: Math.max(4, s.target.top - 34) }
    s.paint(0.08, 0.66, (b, k) => bell(b, { x: at.x, y: mix(at.y - 60, at.y, ease.back(span(k, 0, 0.2))) }, Math.sin(span(k, 0.2, 1) * Math.PI * 4) * 0.5 * (1 - k), 1 - span(k, 0.85, 1)))
    range(3).forEach((i) => s.paint(0.24 + i * 0.12, 0.34, (b, k) => b.hoop(at.x, at.y + 26, mix(18, 86, ease.out(k)), GOLD[1], 3, 0.8 * (1 - k))))
    s.shake(0.24)
  },
  notYet: (s) => {
    horn(s)
    shine(s, 0.12, 0.62, { x: s.target.x, y: s.target.feet - 10 }, { rays: 12, reach: 120, color: GOLD[0], alpha: 0.45 })
    s.paint(0.08, 0.5, (b, k) => {
      const [from, to] = [captainAt(s), { x: s.target.x, y: s.target.feet - 16 }]
      const reach = ease.out(span(k, 0, 0.35))
      const rope = range(13).map((i) => between(from, to, (i / 12) * reach, 34 * (1 - span(k, 0.35, 0.7))))
      b.stroke(rope, BRASS, 5, 5, fadeOut(k))
      b.stroke(rope, '#ffe3a1', 2, 2, fadeOut(k))
    })
    s.burst(0.3, s.target, rainfall('star', { count: 12, size: 1 }), GOLD)
  },
  allHands: (s) => {
    horn(s)
    s.team.forEach((mate, i) => {
      s.paint(0.1 + i * 0.05, 0.3, (b, k) => b.stroke([between(mate, s.target, span(k, 0.35, 1), 18), between(mate, s.target, span(k, 0, 0.7), 18)], [CORAL, GOLD[0], '#7fd0ff'][i % 3]!, 2, 7))
      s.echo(0.1 + i * 0.05, 0.3, (k) => ({ ...between({ x: mate.x, y: mate.feet }, { x: s.target.x - s.ahead * 30, y: s.target.feet }, ease.out(k), 12), alpha: 0.55 * (1 - k) }), { of: mate })
    })
    s.paint(0.34, 0.24, (b, k) => b.hoop(s.target.x, s.target.y, mix(16, 60, ease.out(k)), '#ffffff', 5, 1 - k))
  },
  comeAbout: (s) => {
    horn(s)
    const { x, y, w } = s.teamMid
    s.paint(0.08, 0.56, (b, k) => {
      const [wide, end] = [Math.min(w * 0.62, 150), ease.both(span(k, 0, 0.75))]
      const turn = (share: number) => {
        const angle = Math.PI + s.ahead * share * Math.PI * 1.85
        return { x: x + s.ahead * Math.cos(angle) * wide, y: y + Math.sin(angle) * 34 * s.ahead }
      }
      const path = range(22).map((i) => turn((i / 21) * end))
      const [tip, before] = [path.at(-1)!, path.at(-3)!]
      const way = Math.atan2(tip.y - before.y, tip.x - before.x)
      b.stroke(path, '#2f8f86', 2, 9, fadeOut(k))
      b.stroke(path, '#d6fff4', 1, 4, fadeOut(k))
      b.poly([-2.4, 0, 2.4].map((side) => ({ x: tip.x + Math.cos(way + side) * 17, y: tip.y + Math.sin(way + side) * 17 })), '#d6fff4', fadeOut(k))
    })
  },
  turnTide: (s) => {
    horn(s)
    s.paint(0.06, 0.66, (b, k) => {
      const front = mix(-40, s.width + 90, ease.both(k))
      const ground = Math.max(s.teamMid.feet, s.foeMid.feet) + 6
      const place = (x: number) => (s.ahead > 0 ? x : s.width - x)
      const crest = range(18).map((i) => {
        const x = front - i * 16
        return { x: place(x), y: ground - 74 * Math.max(0, Math.sin(Math.min(1, (i + 0.4) / 5) * Math.PI * 0.62)) * (1 - i / 22) - Math.sin(i * 1.7 + k * 14) * 3 }
      })
      b.poly([{ x: place(front + 6), y: ground }, ...crest, { x: crest.at(-1)!.x, y: ground }], '#2f7fd0', 0.78)
      b.poly([{ x: place(front + 6), y: ground }, ...crest.map(({ x, y }) => ({ x, y: y + 18 })), { x: crest.at(-1)!.x, y: ground }], '#7fd0ff', 0.5)
      b.stroke(crest.slice(0, 11), '#ffffff', 5, 2)
    })
  },
}
