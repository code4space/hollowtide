import type { Ctx } from '../../hub/scene/canvas'
import { Fire } from '../../hub/scene/fire'
import { drawGlow, FIRELIGHT, flicker, MOONLIGHT } from '../../hub/scene/glow'
import { css } from '../../hub/scene/light'
import { CRYSTALS, HEARTH, LOOSE_BOARD, RING, SHELLS, SPOTS, STONES, THINGS } from '../coveMap'
import { inside, POOLS, surfaceAt } from '../land'
import { nearest, type Drawn, type Guest, type Living, type Tools } from './living'

// Pentatonic, so any order sounds meant
const SCALE = [0.75, 0.84, 1, 1.12, 1.26, 1.5, 1.68]
const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed)

// Seven shells in a row. Somebody tuned them.
export class SingingShells implements Living {
  private readonly pressed = SHELLS.map(() => 0)
  private readonly under = SHELLS.map(() => false)
  private tune = 0

  constructor(private readonly tools: Tools) {}

  step(dt: number, guests: readonly Guest[]) {
    SHELLS.forEach(({ x, y }, i) => {
      this.pressed[i] = Math.max(0, this.pressed[i]! - dt * 3)
      const trodden = guests.some((guest) => Math.abs(guest.x - x) < 10 && Math.abs(guest.y - y) < 14 && guest.speed > 4)
      if (trodden && !this.under[i]) this.ring(i)
      this.under[i] = trodden
    })
  }

  private ring(i: number) {
    const { bits, sound, say } = this.tools
    const { x, y } = SHELLS[i]!
    this.pressed[i] = 1
    sound('select', { pitch: SCALE[i] })
    bits.mark('note', x, y - 12)
    this.tune = i === this.tune ? this.tune + 1 : i === 0 ? 1 : 0
    if (this.tune < SHELLS.length) return
    this.tune = 0
    SHELLS.forEach((shell, k) => { sound('select', { pitch: SCALE[k]! * 2, delay: 0.2 + k * 0.09 }); bits.mark('gleam', shell.x, shell.y - 16) })
    say('All seven, in order. Out in the bay something large hums the next one.')
  }

  items(): Drawn[] {
    return SHELLS.map(({ x, y, sprite }, i) => ({ x, y: y - 6, draw: (ctx) => this.tools.atlas.draw(ctx, sprite, x, y + (this.pressed[i]! > 0.5 ? 1 : 0) - Math.round(Math.sin(this.pressed[i]! * Math.PI) * 3)) }))
  }
}

const GLASS = SPOTS.crystals!
const [TEAL, VIOLET] = [[24, 84, 92], [84, 38, 104]] as const
// Crystals wake for somebody cheerful, a little for anybody
export class Crystals implements Living {
  private readonly lit = CRYSTALS.map(() => 0)
  private shelf = 0

  constructor(private readonly tools: Tools) {}

  private wanted(guests: readonly Guest[], x: number, y: number) {
    if (nearest(guests.filter(({ cheerful }) => cheerful), x, y) < 84) return 1
    return nearest(guests, x, y) < 52 ? 0.55 : 0
  }

  step(dt: number, guests: readonly Guest[]) {
    CRYSTALS.forEach(({ x, y }, i) => {
      const [was, aim] = [this.lit[i]!, this.wanted(guests, x, y)]
      this.lit[i] = was + (aim - was) * ease(dt, aim > was ? 3 : 0.8)
      if (was < 0.5 && this.lit[i]! >= 0.5) this.tools.sound('castLumen', { pitch: 0.8 + (i % 4) * 0.2 })
    })
    const aim = this.wanted(guests, GLASS.x, GLASS.y + 24)
    const was = this.shelf
    this.shelf += (aim - was) * ease(dt, 1.6)
    if (was < 0.6 && this.shelf >= 0.6) [0, 2, 4].forEach((k, i) => this.tools.sound('select', { pitch: SCALE[k]! * 1.5, delay: i * 0.13 }))
  }

  items(time: number): Drawn[] {
    const { atlas } = this.tools
    return [
      ...CRYSTALS.map(({ sprite, x, y, flip }, i) => ({ x, y: y + 0.1, draw: (ctx: Ctx) => this.over(ctx, () => atlas.draw(ctx, `${sprite}-lit`, x, y, { flip }), this.lit[i]!) })),
      ...atlas.marks('glass-shelf', 'glass').slice(0, 5).map(([gx, gy], i) => ({
        x: 1878 + gx, y: 324.1, draw: (ctx: Ctx) => {
          const hop = Math.round(Math.max(0, Math.sin(time * 5 - i * 0.9)) * this.shelf * 2)
          atlas.draw(ctx, `glass-${i}`, 1878 + gx, 324 + gy - hop)
          this.over(ctx, () => atlas.draw(ctx, `glass-${i}-lit`, 1878 + gx, 324 + gy - hop), this.shelf * (0.6 + Math.sin(time * 5 - i * 0.9) * 0.4))
        },
      })),
    ]
  }

  private over(ctx: Ctx, draw: () => void, share: number) {
    if (share < 0.03) return
    ctx.globalAlpha = Math.min(1, share)
    draw()
    ctx.globalAlpha = 1
  }

  // By night they are the only lamps in there
  glow(ctx: Ctx, time: number) {
    const { night } = this.tools.light()
    CRYSTALS.forEach(({ sprite, x, y }, i) => {
      const small = sprite === 'crystal-c'
      const tint = sprite === 'crystal-b' ? VIOLET : TEAL
      const power = 0.34 + this.lit[i]! * 0.6 + Math.sin(time * 1.1 + i) * 0.07
      drawGlow(ctx, x, y - (small ? 14 : 28), small ? 30 : 54, tint, power + night * 0.3)
      drawGlow(ctx, x, y - 4, small ? 62 : 112, tint, night * (0.42 + this.lit[i]! * 0.4))
    })
    drawGlow(ctx, GLASS.x, GLASS.y - 6, 74, MOONLIGHT, 0.2 + night * 0.35 + this.shelf * 0.6)
  }
}

const EIGHTH = { x: RING.x + 104, y: RING.y - 34 }
// Stand still inside and count them
export class StoneRing implements Living {
  private lit = 0
  private still = 0
  private told = false
  private stray = { x: EIGHTH.x, hops: 0, hop: 0 }

  constructor(private readonly tools: Tools) {}

  private get evening() { const { hour } = this.tools.light(); return hour >= 17 || hour < 5 }

  step(dt: number, guests: readonly Guest[]) {
    const { sound, say } = this.tools
    const inRing = guests.find((guest) => guest.drifter && inside({ ...RING, rx: 46, ry: 18 }, guest.x, guest.y))
    this.still = inRing && inRing.speed < 4 ? this.still + dt : 0
    const before = Math.floor(this.lit)
    this.lit = this.still > 1 ? Math.min(7, this.lit + dt * 3.4) : Math.max(0, this.lit - dt * 5)
    if (Math.floor(this.lit) > before) sound('select', { pitch: SCALE[before % 7]! * 0.5 })
    if (this.lit >= 7 && !this.told) {
      this.told = true
      say('Seven stones, and a warm feeling that somebody has counted you as well.')
    }
    this.walk(dt, guests)
  }

  // In the evening there are eight
  private walk(dt: number, guests: readonly Guest[]) {
    const { stray } = this
    if (!this.evening) return void Object.assign(stray, { x: EIGHTH.x, hops: 0, hop: 0 })
    if (stray.hop > 0) {
      stray.hop = Math.max(0, stray.hop - dt * 2.4)
      stray.x += 46 * dt
      return
    }
    if (stray.hops < 9 && nearest(guests, stray.x, EIGHTH.y) < 60) {
      stray.hop = 1
      stray.hops += 1
      this.tools.sound('step', { pitch: 0.6 })
      if (stray.hops === 1) this.tools.say('The eighth stone would rather not be counted.')
    }
  }

  items(): Drawn[] {
    const { x, hop, hops } = this.stray
    if (!this.evening || hops >= 9) return []
    return [{ x, y: EIGHTH.y, draw: (ctx) => this.tools.atlas.draw(ctx, 'menhir-1', Math.round(x), Math.round(EIGHTH.y - Math.sin(hop * Math.PI) * 6)) }]
  }

  glow(ctx: Ctx, time: number) {
    STONES.forEach(({ sprite, x, y }, i) => {
      const share = Math.min(1, Math.max(0, this.lit - i))
      if (share <= 0) return
      const [[, up]] = this.tools.atlas.marks(sprite, 'rune') as [readonly [number, number]]
      drawGlow(ctx, x, y + up, 28, [40, 104, 92], share * (0.8 + Math.sin(time * 3 + i) * 0.15))
      ctx.fillStyle = '#c9fff0'
      ctx.fillRect(x - 1, y + up - 3, 2, 5)
      ctx.fillRect(x - 3, y + up - 1, 6, 1)
    })
  }
}

const CAPS = THINGS.filter(({ sprite }) => sprite === 'mushrooms')
const TREE = { x: 316, y: 312 }
// Mushrooms that cough, a board that complains, a tree that looks back
export class Oddities implements Living {
  private readonly rest = CAPS.map(() => 0)
  private dip = 0
  private eyes = 0
  private puddle = 0

  constructor(private readonly tools: Tools) {}

  step(dt: number, guests: readonly Guest[], time: number) {
    const { bits, sound, floor, light } = this.tools
    CAPS.forEach(({ x, y }, i) => {
      this.rest[i] = Math.max(0, this.rest[i]! - dt)
      if (this.rest[i]! > 0 || nearest(guests, x, y) > 18) return
      this.rest[i] = 3
      sound('status', { pitch: 1.8 })
      for (let k = 0; k < 3; k++) bits.mark('puff', x - 6 + k * 6, y - 12)
    })
    const heavy = guests.some(({ x, y }) => Math.abs(x - LOOSE_BOARD.x - 6) < 8 && y > LOOSE_BOARD.y)
    if (heavy && this.dip < 0.1) sound('step', { pitch: 0.5 })
    this.dip += ((heavy ? 1 : 0) - this.dip) * ease(dt, 14)
    // Somebody lives in there, at night
    const watches = light().lamps > 0.4 && nearest(guests, TREE.x, TREE.y) > 110 && time % 7 < 6.7
    this.eyes += ((watches ? 1 : 0) - this.eyes) * ease(dt, 9)
    this.puddle -= dt
    if (this.puddle > 0) return
    for (const guest of guests) if (guest.speed > 12 && surfaceAt(guest.x, guest.y) === 'water') { floor.ripple(guest.x, guest.y); this.puddle = 0.26 }
    const { rock } = POOLS
    if (this.puddle <= 0 && nearest(guests, rock.x, rock.y) < 78) {
      floor.ripple(rock.x + Math.sin(time * 3) * 22, rock.y + Math.cos(time * 2) * 5, 0.5)
      this.puddle = 0.9
    }
  }

  drawBoard(ctx: Ctx) {
    this.tools.atlas.draw(ctx, 'board-loose', LOOSE_BOARD.x, LOOSE_BOARD.y + Math.round(this.dip * 3))
  }

  items(): Drawn[] {
    if (this.eyes < 0.5) return []
    const { atlas, light } = this.tools
    return [{
      x: TREE.x, y: TREE.y + 0.1, draw: (ctx) => {
        ctx.fillStyle = css(light().ink.one[5]!)
        for (const [x, y] of atlas.marks('hollow-tree', 'eyes')) ctx.fillRect(TREE.x + x - 1, TREE.y + y, 3, this.eyes > 0.9 ? 3 : 1)
      },
    }]
  }
}

const ADRIFT = { x: 1196, y: 262 }
export const BEACHED = { x: 1180, y: 352 }
const LETTERS = [
  'A list. Bread, string, a new list.', 'It says: please disregard my previous bottle.', 'A very good drawing of a duck. No comment.', 'Half a love letter. The better half, you suspect.',
  'It says: if found, please throw further.', 'Empty, but it smells of summer.',
]
// Comes in with the waves, says its piece, goes again
export class Bottle implements Living {
  // Seconds until it washes in, null while it lies here
  private away: number | null = null
  private drift = 1
  private read = 0

  constructor(private readonly tools: Tools, private readonly landmark: boolean) {
    if (!landmark) this.away = 9
  }

  get here() { return this.away === null && this.drift >= 1 }

  open() {
    this.tools.sound('page')
    this.tools.say(LETTERS[this.read % LETTERS.length]!)
    this.read += 1
    this.away = 70
  }

  step(dt: number) {
    if (this.landmark) return
    if (this.away !== null) {
      this.away -= dt
      if (this.away > 0) return
      this.away = null
      this.drift = 0
    }
    if (this.drift < 1 && (this.drift = Math.min(1, this.drift + dt / 7)) === 1) this.tools.sound('wave', { pitch: 1.6 })
  }

  items(time: number): Drawn[] {
    if (this.away !== null) return []
    const share = this.drift * this.drift
    const [x, y] = [ADRIFT.x + (BEACHED.x - ADRIFT.x) * share, ADRIFT.y + (BEACHED.y - ADRIFT.y) * share]
    const bob = this.drift < 0.8 ? Math.round(Math.sin(time * 2.4) * 2) : 0
    return [{ x, y, draw: (ctx) => this.tools.atlas.draw(ctx, 'bottle', Math.round(x), Math.round(y) + bob) }]
  }
}

// Burns all day, for whoever is late
export class Campfire implements Living {
  private readonly fire = new Fire()
  private rest = 0
  private roar = 0

  constructor(private readonly tools: Tools) {}

  poke() {
    const { bits, sound, say, random } = this.tools
    this.roar = 1
    for (let i = 0; i < 16; i++) bits.ember(HEARTH.x + (random() - 0.5) * 18, HEARTH.y - 14 - random() * 8)
    sound('castEmber', { pitch: 0.8 })
    say(random() < 0.5 ? 'The fire tells you exactly what it thinks of that.' : 'Sparks go up, and pretend to be stars for a moment.')
  }

  step(dt: number) {
    const { bits, light, random } = this.tools
    this.fire.step(dt * (1 + this.roar))
    this.roar = Math.max(0, this.roar - dt * 0.6)
    this.rest -= dt
    if (this.rest > 0) return
    this.rest = 0.5 + random() * (light().lamps > 0.5 ? 0.5 : 1.6)
    bits.ember(HEARTH.x + (random() - 0.5) * 12, HEARTH.y - 18)
  }

  items = (): Drawn[] => [{ x: HEARTH.x, y: HEARTH.y + 0.1, draw: (ctx) => this.fire.draw(ctx, HEARTH.x, HEARTH.y - 5) }]

  glow(ctx: Ctx, time: number) {
    const { lamps } = this.tools.light()
    drawGlow(ctx, HEARTH.x, HEARTH.y - 16, 70, FIRELIGHT, (0.3 + lamps * 0.6 + this.roar * 0.3) * flicker(time))
  }
}
