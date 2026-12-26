import type { Effect } from '../frame'
import { LOOKS, ring, scatter, type Point } from './elements'
import { FLIGHTS, PLAIN_LOOK, plainFlight, wave } from './flight'
import { burstGuard, chips, coins, contact, IMPACTS, PLAIN, type Struck } from './impacts'
import type { Particle } from './particles'
import { playSignature } from './signatures'

const lookOf = ({ element }: Effect) => (element ? LOOKS[element] : PLAIN_LOOK)

function impact(pool: Particle[], at: Point, strong: boolean) {
  ring(pool, at, '#ffffff', strong ? 26 : 14, strong ? 170 : 100, 0.8)
  scatter(pool, 1, () => ({ glyph: 'star', color: '#ffffff', x: at.x, y: at.y, size: strong ? 4 : 2, life: 0.14 }))
}

function column(pool: Particle[], at: Point, glyph: 'plus' | 'chevron' | 'dot', colors: readonly string[], rising: boolean) {
  scatter(pool, 10, (i) => ({
    glyph, color: colors[i % colors.length]!, x: at.x + ((i * 17) % 44) - 22, y: at.y + (rising ? 18 : -30) + ((i * 7) % 12),
    vy: rising ? -55 : 55, size: i % 3 ? 1 : 2, life: 0.5, delay: (i % 5) * 0.04,
  }))
}

function shatter(pool: Particle[], at: Point) {
  scatter(pool, 18, (i) => ({
    glyph: i % 2 ? 'crystal' : 'dot', color: i % 3 ? '#a5dcff' : '#ffffff', x: at.x + ((i * 11) % 32) - 16, y: at.y + ((i * 7) % 32) - 16,
    vx: (((i * 11) % 32) - 16) * 7, vy: -60 + ((i * 7) % 32), ay: 320, size: i % 4 ? 1 : 2, life: 0.45,
  }))
}

// Two forces meet: in, then out
function react(pool: Particle[], at: Point, colors: readonly string[]) {
  ring(pool, at, '#ffffff', 30, 210, 0.7)
  scatter(pool, 28, (i) => {
    const angle = (i / 28) * Math.PI * 2
    return {
      glyph: i % 4 ? 'dot' : 'star', color: colors[i % colors.length]!, size: i % 4 ? 3 : 2, x: at.x + Math.cos(angle) * 46, y: at.y + Math.sin(angle) * 46,
      vx: -Math.cos(angle) * 330, vy: -Math.sin(angle) * 330, ax: Math.cos(angle) * 2600, ay: Math.sin(angle) * 2600, life: 0.4,
    }
  })
}

function puff(pool: Particle[], at: Point) {
  scatter(pool, 12, (i) => ({
    glyph: i % 3 ? 'dot' : 'orb', color: i % 2 ? '#b9aed6' : '#f3ead2', x: at.x + ((i * 19) % 40) - 20, y: at.y + 6 + ((i * 7) % 16), size: i % 3 ? 2 : 1,
    vx: ((i % 5) - 2) * 14, vy: -18, life: 0.45,
  }))
}

// Feet of a middling body, below its middle
const TO_FLOOR = 30
const struckAt = (at: Point, { power = 2 }: Effect, from?: Point): Struck => ({ at, floor: at.y + TO_FLOOR, power, away: from && from.x > at.x ? -1 : 1 })

function strike(pool: Particle[], effect: Effect, target: Point, from?: Point) {
  switch (effect.kind) {
    case 'impact': {
      const struck = struckAt(target, effect, from)
      contact(pool, struck, lookOf(effect).colors[1])
      if (effect.element) IMPACTS[effect.element](pool, struck, LOOKS[effect.element].colors)
      else PLAIN(pool, struck, PLAIN_LOOK.colors)
      break
    }
    case 'chips':
      chips(pool, struckAt(target, effect, from), effect.power ?? 1)
      break
    case 'coins':
      coins(pool, struckAt(target, effect, from))
      break
    case 'unguard':
      burstGuard(pool, struckAt(target, effect, from))
      break
    case 'travel':
      if (from) (effect.element ? FLIGHTS[effect.element] : plainFlight)(pool, from, target, effect.strong ? 2 : 1, lookOf(effect))
      break
    case 'burst':
      impact(pool, target, Boolean(effect.strong))
      if (effect.element) LOOKS[effect.element].burst(pool, target, effect.strong ? 2 : 1)
      break
    case 'heal':
      column(pool, target, 'plus', ['#9af08c', '#e4ffd9', '#3f9b4c'], true)
      break
    case 'rise':
      column(pool, target, 'chevron', ['#ffd35c', '#fff6dd'], true)
      break
    case 'sink':
      column(pool, target, 'chevron', ['#8a78c8', '#f2795c'], false)
      break
    case 'glow':
      ring(pool, { x: target.x, y: target.y + 16 }, lookOf(effect).colors[0], 24, 70, 0.35)
      column(pool, target, 'dot', lookOf(effect).colors, true)
      break
    case 'shield':
      ring(pool, target, '#a5dcff', 26, 75, 1.1)
      ring(pool, target, '#ffffff', 14, 45, 1.1)
      break
    case 'shatter':
      shatter(pool, target)
      break
    case 'reaction':
      react(pool, target, lookOf(effect).colors)
      break
    case 'faint':
      puff(pool, target)
      break
  }
}

export function emit(pool: Particle[], effect: Effect, at: (id: string) => Point | undefined) {
  const targets = effect.to.map(at).filter((point): point is Point => Boolean(point))
  if (!targets.length) return
  const from = effect.from ? at(effect.from) : undefined
  if (effect.kind === 'wave') return wave(pool, targets, effect.element, effect.strong ? 2 : 1, lookOf(effect))
  if (effect.kind === 'signature') return playSignature(effect.skillId ?? '', effect.element, { pool, targets, from: from ?? targets[0]! })
  for (const target of targets) strike(pool, effect, target, from)
}
