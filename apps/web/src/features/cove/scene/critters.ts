import type { CornerId } from '@hollowtide/contracts'
import type { Ctx } from '../../hub/scene/canvas'
import { drawGlow } from '../../hub/scene/glow'
import { drawShadow } from '../../hub/scene/crewView'
import { css } from '../../hub/scene/light'
import { FLAT } from '../coveMap'
import { nearest, type Drawn, type Guest, type Living, type Tools } from './living'

const between = (random: () => number, low: number, high: number) => low + random() * (high - low)

interface Crab { home: readonly [number, number]; x: number; y: number; vx: number; hidden: number; wait: number }
// Out for a walk until somebody comes
export class Crabs implements Living {
  private readonly crabs: Crab[]

  constructor(private readonly tools: Tools) {
    this.crabs = FLAT.filter(({ sprite }) => sprite === 'burrow').map(({ x, y }, i) => ({ home: [x, y], x: x + 14 - i * 9, y, vx: 0, hidden: 0, wait: i }))
  }

  step(dt: number, guests: readonly Guest[]) {
    const { random, sound } = this.tools
    for (const crab of this.crabs) {
      const [hx, hy] = crab.home
      const close = nearest(guests, crab.x, crab.y)
      if (crab.hidden > 0) {
        crab.hidden = close < 70 ? Math.max(crab.hidden, 1.4) : crab.hidden - dt
        continue
      }
      const away = hx - crab.x
      if (close < 64) {
        crab.x += Math.sign(away) * Math.min(Math.abs(away), 110 * dt)
        crab.y = hy
        crab.vx = Math.sign(away) * 110
        if (Math.abs(away) < 2) { crab.hidden = between(random, 2.6, 6); sound('tick', { pitch: 1.6 }) }
        continue
      }
      crab.wait -= dt
      if (crab.wait < 0) {
        crab.vx = random() < 0.4 ? 0 : (random() < 0.5 ? -1 : 1) * between(random, 8, 20)
        crab.wait = between(random, 0.7, 2.4)
      }
      if (Math.abs(crab.x + crab.vx * dt - hx) > 30) crab.vx = -crab.vx
      crab.x += crab.vx * dt
    }
  }

  items(time: number): Drawn[] {
    return this.crabs.flatMap(({ home, x, y, vx, hidden }) => {
      if (hidden > 1.2) return []
      const name = hidden > 0 ? 'crab-2' : vx ? `crab-${Math.floor(time * 8) % 2}` : 'crab-0'
      const [px, py] = hidden > 0 ? home : [x, y]
      return [{ x: px, y: py + 1, draw: (ctx: Ctx) => this.tools.atlas.draw(ctx, name, Math.round(px), Math.round(py) + 2) }]
    })
  }
}

interface Gull { home: readonly [number, number]; x: number; y: number; z: number; vx: number; state: 'stands' | 'leaves' | 'gone' | 'lands'; wait: number; side: 1 | -1; beat: number }
const FLAPS = ['up', 'flat', 'down', 'flat']
export const flap = (time: number) => `seagull-${FLAPS[Math.floor(time * 9) % 4]}`
// Pretends not to know you
export class ShoreGulls implements Living {
  private readonly gulls: Gull[]

  constructor(private readonly tools: Tools, open: readonly CornerId[]) {
    const homes: (readonly [number, number])[] = [[1524, 384], [1552, 398], [1586, 380], ...(open.includes('jetty') ? [[2916, 398], [2952, 384]] as const : [])]
    this.gulls = homes.map((home, i) => ({ home, x: home[0], y: home[1], z: 0, vx: 0, state: 'stands', wait: i * 1.7, side: i % 2 ? 1 : -1, beat: i }))
  }

  step(dt: number, guests: readonly Guest[]) {
    for (const gull of this.gulls) this[gull.state](gull, dt, guests)
  }

  private stands(gull: Gull, dt: number, guests: readonly Guest[]) {
    const { random, sound } = this.tools
    gull.wait -= dt
    if (gull.wait < 0) { gull.side = random() < 0.5 ? -1 : 1; gull.wait = between(random, 1, 4) }
    const scare = guests.find((guest) => guest.speed > 24 && nearest([guest], gull.x, gull.y) < 74)
    if (!scare) return
    Object.assign(gull, { state: 'leaves', vx: (gull.x < scare.x ? -1 : 1) * between(random, 60, 96), side: gull.x < scare.x ? -1 : 1 })
    sound('wind', { pitch: 1.7 + random() * 0.4 })
  }
  private leaves(gull: Gull, dt: number) {
    gull.x += gull.vx * dt
    gull.z += (46 + gull.z * 0.7) * dt
    if (gull.z > 420) Object.assign(gull, { state: 'gone', wait: between(this.tools.random, 9, 20) })
  }
  private gone(gull: Gull, dt: number, guests: readonly Guest[]) {
    gull.wait -= dt
    const [x, y] = gull.home
    if (gull.wait > 0 || nearest(guests, x, y) < 130) return
    const side = this.tools.random() < 0.5 ? -1 : 1
    Object.assign(gull, { state: 'lands', x: x - side * 260, y, z: 250, vx: side * 80, side })
  }
  private lands(gull: Gull, dt: number, guests: readonly Guest[]) {
    const [x] = gull.home
    const far = Math.abs(x - gull.x)
    gull.x += Math.sign(x - gull.x) * Math.min(far, 80 * dt)
    gull.z = far * 0.96
    if (nearest(guests, gull.x, gull.y) < 74 && gull.z < 60) gull.state = 'leaves'
    else if (far < 1) Object.assign(gull, { state: 'stands', z: 0, wait: 2 })
  }

  items(time: number): Drawn[] {
    const { atlas, light } = this.tools
    return this.gulls.filter(({ state }) => state !== 'gone').map(({ x, y, z, side, state, beat }) => ({
      x, y, draw: (ctx: Ctx) => {
        if (z < 90) drawShadow(ctx, x, y + 1, 9, 2, css(light().ink.one[3]!), 0.32)
        const pecks = state === 'stands' && Math.sin(time * 1.3 + beat * 2) > 0.9
        const name = state === 'stands' ? (pecks ? 'seagull-peck' : 'seagull-stand') : state === 'lands' && z > 40 ? 'seagull-flat' : flap(time + beat)
        atlas.draw(ctx, name, Math.round(x), Math.round(y - z), { flip: side < 0 })
      },
    }))
  }
}

interface Flutter { x: number; y: number; z: number; tx: number; ty: number; hue: string; beat: number; wait: number }
const MEADOW = [[612, 340], [266, 420], [440, 334], [662, 316], [150, 330], [540, 380]] as const
// Butterflies while there is sun, fireflies after
export class Flutters implements Living {
  private readonly all: Flutter[]

  constructor(private readonly tools: Tools) {
    this.all = Array.from({ length: 12 }, (_, i) => {
      const [x, y] = MEADOW[i % MEADOW.length]!
      return { x, y, z: 20 + (i % 4) * 9, tx: x, ty: y, hue: i % 2 ? 'gold' : 'coral', beat: i * 1.7, wait: i * 0.4 }
    })
  }

  private get dark() { return this.tools.light().lamps > 0.5 }

  step(dt: number, guests: readonly Guest[], time: number) {
    const { random } = this.tools
    const drifter = guests.find((guest) => guest.drifter)
    for (const one of this.all) {
      one.wait -= dt
      const near = drifter && Math.hypot(drifter.x - one.x, drifter.y - one.y)
      // Light likes company, wings do not
      if (this.dark && drifter && near! < 170 && drifter.speed < 5) [one.tx, one.ty] = [drifter.x + Math.cos(time * 0.8 + one.beat) * 44, drifter.y + Math.sin(time * 0.8 + one.beat) * 16]
      else if (!this.dark && drifter && near! < 40 && drifter.speed > 20) [one.tx, one.ty, one.wait] = [one.x + (one.x < drifter.x ? -80 : 80), one.y - 14, 2]
      else if (one.wait < 0) {
        const [x, y] = MEADOW[Math.floor(random() * MEADOW.length)]!
        ;[one.tx, one.ty, one.wait] = [x + (random() - 0.5) * 60, y + (random() - 0.5) * 30, between(random, 2, 6)]
      }
      const ease = 1 - Math.exp(-dt * 0.9)
      one.x += (one.tx - one.x) * ease + Math.sin(time * 2.3 + one.beat) * 14 * dt
      one.y += (one.ty - one.y) * ease
    }
  }

  items(time: number): Drawn[] {
    if (this.dark) return []
    return this.all.slice(0, 6).map(({ x, y, z, hue, beat }) => ({
      x, y, draw: (ctx: Ctx) => this.tools.atlas.draw(ctx, `butterfly-${hue}-${Math.floor(time * 9 + beat) % 2}`, Math.round(x), Math.round(y - z - Math.sin(time * 3 + beat) * 5)),
    }))
  }

  glow(ctx: Ctx, time: number) {
    if (!this.dark) return
    for (const { x, y, z, beat } of this.all) {
      const shine = Math.max(0, Math.sin(time * 1.4 + beat * 2))
      const [px, py] = [Math.round(x), Math.round(y - z + Math.sin(time * 1.7 + beat) * 6)]
      drawGlow(ctx, px, py, 12, [120, 130, 40], shine * 0.8)
      ctx.globalAlpha = 0.25 + shine * 0.75
      ctx.fillStyle = '#f4f7a0'
      ctx.fillRect(px, py, 1, 1)
    }
    ctx.globalAlpha = 1
  }
}

interface Fish { x: number; row: number; vx: number; hop: number; wait: number }
interface Jelly { x: number; y: number; beat: number; shy: number }
// Under and around the jetty
export class SeaFolk implements Living {
  private readonly fish: Fish[]
  private readonly jellies: Jelly[]

  constructor(private readonly tools: Tools) {
    const { random } = tools
    this.fish = Array.from({ length: 7 }, (_, i) => ({ x: 2380 + i * 96, row: 426 + (i % 3) * 13, vx: (i % 2 ? 1 : -1) * between(random, 12, 26), hop: -1, wait: between(random, 2, 12) }))
    this.jellies = Array.from({ length: 6 }, (_, i) => ({ x: 2400 + i * 118, y: i % 2 ? 300 : 446, beat: i * 1.3, shy: 0 }))
  }

  step(dt: number, guests: readonly Guest[]) {
    const { random, bits, sound } = this.tools
    for (const one of this.fish) {
      const runner = guests.find((guest) => guest.speed > 70 && Math.abs(guest.x - one.x) < 70 && guest.x > 2330)
      if (runner && one.hop < 0) one.vx = (one.x < runner.x ? -1 : 1) * 96
      else one.vx += (Math.sign(one.vx) * 18 - one.vx) * dt
      one.x += one.vx * dt
      if (one.x < 2356 || one.x > 3056) one.vx = one.x < 2356 ? Math.abs(one.vx) : -Math.abs(one.vx)
      one.wait -= dt
      if (one.wait < 0 && one.hop < 0) { one.hop = 0; bits.splash(one.x, one.row, 4) }
      if (one.hop < 0) continue
      one.hop += dt
      if (one.hop < 0.8) continue
      bits.splash(one.x, one.row, 7)
      if (nearest(guests, one.x, one.row) < 260) sound('wave', { pitch: 2.4 })
      Object.assign(one, { hop: -1, wait: between(random, 7, 20) })
    }
    for (const jelly of this.jellies) {
      const close = nearest(guests, jelly.x, jelly.y) < 74
      jelly.shy += ((close ? 1 : 0) - jelly.shy) * (1 - Math.exp(-dt * 1.4))
    }
  }

  // In the water, before the planks are drawn
  drawBelow(ctx: Ctx, time: number) {
    const { atlas, light } = this.tools
    for (const { x, row, vx, hop } of this.fish) {
      if (hop >= 0) {
        atlas.draw(ctx, 'fish', Math.round(x), Math.round(row - Math.sin((hop / 0.8) * Math.PI) * 26), { flip: vx > 0 })
        continue
      }
      ctx.globalAlpha = 0.3
      ctx.fillStyle = css(light().ink.one[3]!)
      ctx.fillRect(Math.round(x) - 5, row, 10, 2)
      ctx.fillRect(Math.round(x) - 3, row - 1, 6, 4)
      ctx.fillRect(Math.round(x) + (vx > 0 ? -8 : 6), row - 1, 2, 4)
    }
    const dark = light().lamps
    if (dark > 0.2) for (const { x, y, beat, shy } of this.jellies) {
      const [px, py] = [Math.round(x + Math.sin(time * 0.3 + beat) * 14), Math.round(y + Math.sin(time * 0.9 + beat) * 4 + shy * 26)]
      ctx.globalAlpha = dark * (0.7 - shy * 0.6)
      atlas.draw(ctx, 'jelly', px, py)
      drawGlow(ctx, px, py - 4, 26, [30, 92, 96], dark * (0.55 + Math.sin(time * 1.8 + beat) * 0.25) * (1 - shy * 0.8))
    }
    ctx.globalAlpha = 1
  }

  items = () => []
}

const SEATS = [[990, 322, -42], [1118, 323, -39], [898, 313, -64], [1236, 333, -60]] as const
const MEWS = [
  'The cat looks at you as if you had come about the hole.', 'It allows one finger, briefly, behind one ear.', 'It has moved. It was always going to.', 'The cat was here first, and has the hair to prove it.',
]
// Lives in the boat, owns the rest
export class Cat implements Living {
  private seat = 0
  private met = 0
  private duck = 0
  private near = false

  constructor(private readonly tools: Tools) {}

  get at() { const [x, y, z] = SEATS[this.seat]!; return { x, y, z } }

  greet() {
    const { bits, say, sound } = this.tools
    const { x, y, z } = this.at
    say(MEWS[this.met % MEWS.length]!)
    sound('select', { pitch: 1.9 })
    bits.mark(this.met % 4 === 1 ? 'heart' : 'puff', x, y + z - 12)
    this.met += 1
    if (this.met % 3 === 0) { this.duck = 1; this.seat = (this.seat + 1) % SEATS.length }
  }

  step(dt: number, guests: readonly Guest[]) {
    this.duck = Math.max(0, this.duck - dt)
    this.near = nearest(guests.filter(({ drifter }) => drifter), this.at.x, this.at.y) < 120
  }

  items(time: number): Drawn[] {
    const { x, y, z } = this.at
    const sinks = this.seat === 0 ? (this.near ? 0 : 5) : 0
    const blinks = !this.near || time % 3.4 > 3.2
    return [{ x, y: this.seat === 0 ? y - 0.5 : y + 0.5, draw: (ctx) => this.duck > 0.5 || this.tools.atlas.draw(ctx, blinks ? 'cat-blink' : 'cat', x, Math.round(y + z + sinks + this.duck * 12)) }]
  }
}
