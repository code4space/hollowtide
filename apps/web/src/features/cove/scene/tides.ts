import type { TideId } from '@hollowtide/contracts'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../hub/scene/canvas'
import { drawShadow } from '../../hub/scene/crewView'
import type { RGB } from '../../hub/scene/data'
import { drawGlow, FIRELIGHT } from '../../hub/scene/glow'
import { css, type Light } from '../../hub/scene/light'
import { seeded } from '../../../life/random'
import { noiseAt } from './noise'
import { backAt, tideAt, type Point } from '../land'
import { boxAround, boxOf } from '../boxes'
import type { Target } from '../targets'
import type { Camera } from './camera'
import { flap } from './critters'
import { gap, type Drawn, type Guest, type Living, type Tools } from './living'

export interface TideKit extends Tools {
  isFree: (x: number, y: number) => boolean
  // Left and right end of where people may walk
  reach: Point
}
export interface TideScene extends Living {
  // Calm skips the way, never what happens
  step: (dt: number, guests: readonly Guest[], time: number, calm?: boolean) => void
  // On the sea, before the sand
  behind?: (ctx: Ctx, camera: Camera, time: number) => void
  // Over the finished picture
  over?: (ctx: Ctx, camera: Camera, time: number) => void
  targets: () => Target[]
  act: (id: string) => void
  // Everybody looks at it
  wonder: () => Point | null
}

const drifterOf = (guests: readonly Guest[]) => guests.find((guest) => guest.drifter)

interface Lantern { x: number; y: number; hue: number; beat: number; speed: number }
// Lights come in on the water. One got stuck.
class LanternNight implements TideScene {
  private readonly afloat: Lantern[]
  private stuck: { x: number; y: number } | null
  private freed = 0
  private wait = 0

  constructor(private readonly kit: TideKit) {
    this.afloat = Array.from({ length: 16 }, (_, i) => ({ x: 840 + ((i * 137) % 900), y: 216 + ((i * 29) % 38), hue: i % 3, beat: i * 1.9, speed: 2 + (i % 4) * 1.4 }))
    this.stuck = this.landing()
  }

  private landing() {
    const x = [1158, 1370, 1076, 1530][this.freed % 4]!
    return { x, y: Math.max(backAt(x) + 3, tideAt(x) + 14) }
  }

  step(dt: number, _guests: readonly Guest[], time: number, calm = false) {
    if (!calm) for (const lantern of this.afloat) {
      lantern.x += lantern.speed * dt
      lantern.y += Math.sin(time * 0.4 + lantern.beat) * 0.6 * dt
      if (lantern.x > 1760) lantern.x = 780
    }
    if (this.stuck) return
    this.wait -= dt
    if (this.wait < 0) this.stuck = this.landing()
  }

  targets(): Target[] {
    if (!this.stuck) return []
    const { x, y } = this.stuck
    return [{ id: 'tide:lantern', kind: 'tide', name: 'A lantern, stuck', verb: 'Push it off', x, y, stand: [x, y + 12], reach: 42, boxes: [boxOf(this.kit.atlas, { sprite: 'paper-0', x, y })] }]
  }

  act() {
    if (!this.stuck) return
    const { x, y } = this.stuck
    this.afloat.push({ x, y: y - 22, hue: this.freed % 3, beat: this.freed, speed: 9 })
    if (this.afloat.length > 24) this.afloat.shift()
    this.stuck = null
    this.wait = 14
    this.freed += 1
    this.kit.sound('heal', { pitch: 1.2 })
    this.kit.say(['It turns once, to say thank you, and joins the others.', 'Off it goes. You find you are waving.', 'There is a name on this one. You do not read it out.'][this.freed % 3]!)
  }

  wonder(): Point | null {
    if (this.stuck) return [this.stuck.x, this.stuck.y]
    const last = this.afloat.at(-1)!
    return last.speed > 8 ? [last.x, last.y] : null
  }

  private lamp(ctx: Ctx, x: number, y: number, hue: number, beat: number, time: number) {
    const bob = Math.round(Math.sin(time * 1.3 + beat) * 1.4)
    this.kit.atlas.draw(ctx, `paper-${hue}`, Math.round(x), Math.round(y) + bob)
    drawGlow(ctx, x, y - 8 + bob, 34, FIRELIGHT, 0.85 + Math.sin(time * 5 + beat) * 0.08)
  }

  behind(ctx: Ctx, _camera: Camera, time: number) {
    for (const { x, y, hue, beat } of [...this.afloat].sort((a, b) => a.y - b.y)) {
      this.lamp(ctx, x, y, hue, beat, time)
      // Its light on the water
      ctx.fillStyle = '#ffcf78'
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = 0.5 - i * 0.1
        ctx.fillRect(Math.round(x - 5 + Math.sin(time * 2 + i + beat) * 2), Math.round(y) + 4 + i * 3, 10 - i * 2, 1)
      }
      ctx.globalAlpha = 1
    }
  }

  items(time: number): Drawn[] {
    if (!this.stuck) return []
    const { x, y } = this.stuck
    return [{ x, y, draw: (ctx) => this.lamp(ctx, x, y, this.freed % 3, 0, time * 0.4) }]
  }
}

const [FOG_W, FOG_H] = [384, 256]
const [WALL, EYE] = [900, 0.6]
const BUOYS: readonly Point[] = [[1636, 404], [1130, 300], [1520, 300], [880, 432], [1338, 440]]
const RINGS_APART = 3
// White to the ankles, a bell somewhere in it
class FogBell implements TideScene {
  private banks: Sheet | null = null
  private wall!: Sheet
  private drifter: Point = [0, 0]
  private seen: Light | null = null
  private thick = 1
  private found = 0
  private wait = 2
  private wake = 99
  private ringing = 0

  constructor(private readonly kit: TideKit) {}

  // Fog takes the colour of the sky behind it
  private bank(): Sheet {
    const light = this.kit.light()
    if (this.banks && this.seen === light) return this.banks
    const sheet = makeSheet(FOG_W, FOG_H)
    const [r, g, b] = light.ink.sky.at(-1) as RGB
    const mist = [r, g, b].map((c) => Math.round(c * 0.7 + 70)) as unknown as RGB
    paintPixels(sheet, (x, y) => {
      const veil = noiseAt(x / 48, y / 13, FOG_W / 48) * 0.64 + noiseAt(x / 16, y / 6, FOG_W / 16) * 0.36
      const step = Math.floor(Math.max(0, veil * 1.7 - 0.42) * 5 + bayer(x, y) * 0.9) / 5
      return pack(...mist, Math.round(Math.min(1, step) * 150))
    })
    this.wall = makeSheet(WALL * 2, WALL)
    // Clear near you, white further off
    paintPixels(this.wall, (x, y) => {
      const far = Math.hypot((x - WALL) / 250, (y - WALL * EYE) / 170)
      const step = Math.floor(Math.min(1, Math.max(0, (far - 0.35) / 0.85)) * 7 + bayer(x, y) * 0.9) / 7
      return pack(...mist, Math.round(Math.min(1, step) * 188))
    })
    this.seen = light
    return (this.banks = sheet)
  }

  private get bell() { return BUOYS[this.found % BUOYS.length]! }

  step(dt: number, guests: readonly Guest[]) {
    const drifter = drifterOf(guests)
    const [x, y] = this.bell
    if (drifter) this.drifter = [drifter.x, drifter.y]
    this.wake += dt
    this.wait -= dt
    this.thick += ((this.found && this.wake < 40 ? 0.3 : 1) - this.thick) * (1 - Math.exp(-dt * 0.8))
    if (this.wait > 0 || !drifter) return
    const far = gap(drifter, x, y)
    // Nearer is quicker and brighter
    this.wait = 0.9 + Math.min(1, far / 700) * RINGS_APART
    this.wake = this.found && this.wake < 40 ? this.wake : 99
    this.ringing = 1
    this.kit.sound('bell', { pitch: 1.5 - Math.min(0.7, far / 1100) })
  }

  targets(): Target[] {
    const [x, y] = this.bell
    const { atlas } = this.kit
    return [{ id: 'tide:bell', kind: 'tide', name: 'The bell in the fog', verb: 'Ring it back', x, y, stand: [x - 22, y + 4], reach: 48, boxes: [boxOf(atlas, { sprite: 'jetty-post', x, y }), boxOf(atlas, { sprite: 'find-mudBell', x: x + 10, y: y - 16 }, y)] }]
  }

  act() {
    this.found += 1
    this.wake = 0
    this.wait = 6
    this.kit.sound('bell', { pitch: 0.8 })
    this.kit.sound('bell', { pitch: 1.2, delay: 0.5 })
    this.kit.say('You ring once. The fog takes a step back, and out at sea somebody rings twice.')
  }

  wonder = () => null

  items(time: number): Drawn[] {
    const [x, y] = this.bell
    return [{
      x, y, draw: (ctx) => {
        this.ringing = Math.max(0, this.ringing - 0.02)
        const swing = Math.round(Math.sin(time * 14) * this.ringing * 2)
        drawShadow(ctx, x, y, 14, 3, css(this.kit.light().ink.one[3]!), 0.3)
        this.kit.atlas.draw(ctx, 'jetty-post', x, y)
        this.kit.atlas.draw(ctx, 'find-mudBell', x + 10 + swing, y - 16)
      },
    }]
  }

  over(ctx: Ctx, { left, top, lens: { width, height } }: Camera, time: number) {
    const [bx, by] = [this.bell[0] - left, this.bell[1] - top]
    const { canvas } = this.bank()
    for (const [pace, near, drop] of [[7, 1, 0], [-4.5, 1.25, 90]] as const) {
      const shift = Math.round((((time * pace + left * near) % FOG_W) + FOG_W) % FOG_W)
      ctx.globalAlpha = this.thick * 0.5
      for (let x = -shift; x < width; x += FOG_W) for (let y = -drop; y < height; y += FOG_H) ctx.drawImage(canvas, x, y)
    }
    ctx.globalAlpha = this.thick
    ctx.drawImage(this.wall.canvas, Math.round(this.drifter[0]) - left - WALL, Math.round(this.drifter[1]) - top - 30 - WALL * EYE)
    ctx.globalAlpha = 1
    // The ring shows at the edge if the bell is out of sight
    if (this.ringing <= 0.1) return
    const [x, y] = [Math.min(width - 14, Math.max(14, bx)), Math.min(height - 30, Math.max(40, by - 24))]
    ctx.fillStyle = '#fff6d6'
    for (const [grow, alpha] of [[1, 0.9], [0.6, 0.6]] as const) {
      const radius = (1.1 - this.ringing) * 26 * grow + 4
      ctx.globalAlpha = this.ringing * alpha
      for (let i = 0; i < 40; i++) ctx.fillRect(Math.round(x + Math.cos(i / 6.4) * radius), Math.round(y + Math.sin(i / 6.4) * radius), 1, 1)
    }
    ctx.globalAlpha = 1
  }
}

interface Star { x: number; y: number; z: number; fallen: number }
const [BURNS, HIGH] = [11, 330]
// Far ones cross the sky, each lane at its own pace
const LANES = [3.1, 4.3, 5.9, 7.7]
const CROSSING = 0.9
const GLOW = 16
class FallingStars implements TideScene {
  private stars: Star[] = []
  private wait = 2.5
  private caught = 0

  constructor(private readonly kit: TideKit) {}

  step(dt: number, guests: readonly Guest[], _time: number, calm = false) {
    const { random, sound, bits, isFree, reach } = this.kit
    const drifter = drifterOf(guests)
    this.wait -= dt
    if (this.wait < 0 && drifter && this.stars.length < 3) {
      this.wait = 5 + random() * 5
      const x = Math.min(reach[1] - 20, Math.max(reach[0] + 20, drifter.x + (random() - 0.5) * 520))
      const y = 310 + random() * 110
      if (isFree(x, y)) this.stars.push({ x, y, z: HIGH, fallen: 0 })
    }
    for (const star of this.stars) {
      if (star.z > 0) {
        star.z = calm ? 0 : Math.max(0, star.z - 260 * dt)
        if (star.z === 0) { sound('castLumen', { pitch: 1.5 }); for (let i = 0; i < 4; i++) bits.mark('gleam', star.x, star.y - 6) }
      } else star.fallen += dt
      if (drifter && star.z === 0 && star.fallen < BURNS && gap(drifter, star.x, star.y) < 20) this.take(star)
    }
    this.stars = this.stars.filter(({ fallen }) => fallen < BURNS)
  }

  private take(star: Star) {
    const { sound, bits, say } = this.kit
    star.fallen = BURNS
    this.caught += 1
    sound('reward', { pitch: 1.3 })
    for (let i = 0; i < 6; i++) bits.mark('gleam', star.x, star.y - 10 - i * 5)
    say(this.caught === 1 ? 'Warm, and about as heavy as a yawn. It goes out in your hand, politely.' : `${this.caught} so far. Nobody is counting, except you.`)
  }

  targets(): Target[] {
    return this.stars.filter(({ z, fallen }) => z === 0 && fallen < BURNS).slice(0, 1).map(({ x, y }) => ({ id: 'tide:star', kind: 'tide', name: 'A fallen star', verb: 'Pick up', x, y, stand: [x, y], reach: 60, boxes: [boxAround(x - GLOW, y - 6 - GLOW, GLOW * 2, GLOW * 2, y)] }))
  }
  act() {
    const star = this.stars.find(({ z, fallen }) => z === 0 && fallen < BURNS)
    if (star) this.take(star)
  }
  wonder(): Point | null {
    const star = this.stars.at(-1)
    return star ? [star.x, star.y - star.z] : null
  }

  items = () => []

  behind(ctx: Ctx, { left, top, lens: { width } }: Camera, time: number) {
    ctx.fillStyle = '#e9f4ff'
    LANES.forEach((every, i) => {
      const [turn, age] = [Math.floor(time / every), time % every]
      if (age > CROSSING) return
      const from = seeded(turn * 7 + i)
      const [x, y] = [left + from() * width + age * 150, top + 12 + from() * 70 + age * 74]
      const share = Math.sin((age / CROSSING) * Math.PI)
      for (let k = 0; k < 16; k++) {
        ctx.globalAlpha = share * (1 - k / 16)
        ctx.fillRect(Math.round(x - k * 2), Math.round(y - k), k < 3 ? 3 : 2, 1)
      }
    })
    ctx.globalAlpha = 1
  }

  glow(ctx: Ctx, time: number) {
    for (const { x, y, z, fallen } of this.stars) {
      const share = z > 0 ? 1 : 1 - fallen / BURNS
      const [px, py] = [Math.round(x + z * 0.62), Math.round(y - 6 - z)]
      drawGlow(ctx, px, py, 40, [120, 104, 62], (0.4 + share * 0.6) * (0.9 + Math.sin(time * 9) * 0.1))
      ctx.fillStyle = '#fff8d8'
      const arm = z > 0 ? 2 : 2 + Math.round(Math.abs(Math.sin(time * 4)) * share)
      ctx.fillRect(px - arm, py, arm * 2 + 1, 1)
      ctx.fillRect(px, py - arm, 1, arm * 2 + 1)
      ctx.fillRect(px - 1, py - 1, 3, 3)
      if (z <= 0) continue
      for (let i = 1; i < 18; i++) {
        ctx.globalAlpha = 0.7 - i * 0.038
        ctx.fillRect(px + Math.round(i * 2.2), py - Math.round(i * 3.5), i < 7 ? 2 : 1, 2)
      }
      ctx.globalAlpha = 1
    }
  }
}

const THIEVES = 3
// Too high to be seen
const GONE = 420
const CRUST: Point = [1330, 398]
interface Thief { x: number; y: number; z: number; vx: number; away: number; beat: number }
// They have eaten everything, and are not done
class GullRaid implements TideScene {
  private thieves: Thief[] = []
  private crumbs = 1
  private wait = 0
  private chased = 0

  constructor(private readonly kit: TideKit) { this.arrive() }

  private arrive() {
    this.crumbs = 1
    this.thieves = Array.from({ length: THIEVES }, (_, i) => ({ x: CRUST[0] + (i - 1) * 24 + 160, y: CRUST[1] + (i % 2) * 9 - 3, z: 150 + i * 40, vx: 0, away: 0, beat: i * 2 }))
  }

  step(dt: number, guests: readonly Guest[], time: number, calm = false) {
    const { sound, say, bits } = this.kit
    if (this.wait > 0) {
      this.wait -= dt
      if (this.wait <= 0) this.arrive()
      return
    }
    const runner = guests.find((guest) => guest.speed > 50 && gap(guest, ...CRUST) < 92)
    this.thieves.forEach((thief, i) => {
      if (thief.away) {
        thief.x += thief.vx * dt
        thief.z = calm ? GONE : thief.z + 130 * dt
        return
      }
      const aim = CRUST[0] + (i - 1) * 21
      thief.x += (aim - thief.x) * (calm ? 1 : 1 - Math.exp(-dt * 1.6))
      thief.z = calm ? 0 : Math.max(0, thief.z - 74 * dt)
      if (runner && Math.abs(runner.x - thief.x) < 58) {
        Object.assign(thief, { away: 1, vx: (thief.x < runner.x ? -1 : 1) * (80 + i * 20) })
        sound('wind', { pitch: 1.8 })
        bits.mark('puff', thief.x, thief.y - 10)
        this.chased += 1
      }
    })
    if (this.thieves.every(({ z, away }) => z === 0 && !away)) this.crumbs = Math.max(0.2, this.crumbs - dt * 0.02 * (1 + Math.sin(time)))
    if (!this.thieves.every(({ away }) => away)) return
    this.wait = 24
    sound('claim')
    say(['You have saved a crust. It is mostly sand.', 'They leave, with dignity, and most of the crust.', `That is ${this.chased} gulls. They are discussing you.`][Math.floor(this.chased / THIEVES - 1) % 3]!)
  }

  targets(): Target[] {
    if (this.wait > 0) return []
    const boxes = this.thieves.filter(({ away }) => !away).map(({ x, y, z }) => boxOf(this.kit.atlas, { sprite: 'seagull-stand', x, y: y - z }, y))
    return [{ id: 'tide:gulls', kind: 'tide', name: 'Three gulls, one crust', verb: 'Shoo', x: CRUST[0], y: CRUST[1], stand: [CRUST[0], CRUST[1] + 6], reach: 60, boxes: [boxAround(CRUST[0] - 5, CRUST[1] - 6, 11, 6, CRUST[1]), ...boxes] }]
  }
  act() {
    for (const thief of this.thieves) if (!thief.away) Object.assign(thief, { away: 1, vx: (thief.beat % 4 ? -1 : 1) * 110, z: Math.max(1, thief.z) })
    this.chased += THIEVES
    this.kit.sound('wind', { pitch: 1.6 })
  }
  wonder = () => (this.wait > 0 ? null : CRUST)

  items(time: number): Drawn[] {
    const { atlas, light } = this.kit
    return [
      { x: CRUST[0], y: CRUST[1] - 1, draw: (ctx) => {
        ctx.fillStyle = '#8a5a44'
        ctx.fillRect(CRUST[0] - 5, CRUST[1] - 5, Math.round(11 * this.crumbs), 5)
        ctx.fillStyle = '#e8c68c'
        ctx.fillRect(CRUST[0] - 4, CRUST[1] - 6, Math.round(9 * this.crumbs), 4)
      } },
      ...this.thieves.filter(({ z }) => z < GONE).map(({ x, y, z, away, vx, beat }) => ({
        x, y, draw: (ctx: Ctx) => {
          if (z < 80) drawShadow(ctx, x, y + 1, 9, 2, css(light().ink.one[3]!), 0.3)
          const name = z > 1 ? flap(time + beat) : Math.sin(time * 5 + beat) > 0 ? 'seagull-peck' : 'seagull-stand'
          atlas.draw(ctx, name, Math.round(x), Math.round(y - z), { flip: away ? vx < 0 : x > CRUST[0] })
        },
      })),
    ]
  }
}

// The market needs no script. The stall stands there.
class MarketDay implements TideScene {
  step() {}
  items = () => []
  targets = () => []
  act() {}
  wonder = () => null
}

const SCENES: Record<TideId, new (kit: TideKit) => TideScene> = { lanternNight: LanternNight, fogBell: FogBell, fallingStars: FallingStars, gullRaid: GullRaid, marketDay: MarketDay }
export const tideScene = (id: TideId, kit: TideKit): TideScene => new SCENES[id](kit)

const isDay = (hour: number) => hour >= 7.4 && hour < 19
// Lanterns and stars bring their own evening
export function hourOf(tide: TideId | null, hour: number): number {
  if (tide === 'lanternNight' && isDay(hour)) return 19.6
  if (tide === 'fallingStars' && isDay(hour)) return 21.6
  return hour
}
