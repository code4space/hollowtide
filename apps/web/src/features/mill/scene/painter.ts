import { Atlas } from '../../hub/scene/atlas'
import type { Camera } from '../../hub/scene/camera'
import { makeSheet, type Ctx, type Sheet } from '../../hub/scene/canvas'
import { drawKin, drawShadow } from '../../hub/scene/crewView'
import type { SceneData } from '../../hub/scene/data'
import { drawGlow, FIRELIGHT, flicker, LitFloor, warmthAt } from '../../hub/scene/glow'
import { KinSheets } from '../../hub/scene/kinSheets'
import { blendAt, css, lightAt, type Light } from '../../hub/scene/light'
import { Particles } from '../../hub/scene/particles'
import { Sky } from '../../hub/scene/sky'
import { Chimneys } from '../../hub/scene/town'
import { Water } from '../../hub/scene/water'
import { HeldWave } from '../../hub/scene/wave'
import type { Random } from '../../../life/random'
import type { Hand } from './hand'
import { drips, keeperAt, mothAt } from './keepers'
import { HORIZON } from './land'
import { Notes } from './notes'
import { houseCare, standsAt, wheelCare, type Plan, type Thing } from './plan'
import { MillWheel } from './wheel'

const FLOOR_LIFT = 12
const FAR = { wide: { wave: 566, spire: 520, cay: 812 }, tall: { wave: 330, spire: 548, cay: 0 } }
const PENNANTS = ['coral', 'gold', 'teal'] as const
const SMOKE_FROM = 2

export interface Shot {
  camera: Camera
  plan: Plan
  level: number
  places: number
  hands: readonly Hand[]
  time: number
  turning: boolean
  // Moth and Perrin step aside for a show
  keepers: boolean
}
interface Item { y: number; draw: () => void }

// Every layer of the mill, back to front
export class Painter {
  readonly atlas: Atlas
  readonly sheets = new KinSheets()
  readonly bits: Particles
  readonly notes = new Notes()
  readonly wheel = new MillWheel()
  light!: Light
  private readonly sky = new Sky()
  private readonly water = new Water()
  private readonly wave: HeldWave
  private readonly lit = new LitFloor()
  private mirror: Sheet = makeSheet(1, 1)
  private chimneys: Chimneys
  private dressed = ''
  private drop = 0

  constructor(data: SceneData, private readonly random: Random) {
    this.atlas = new Atlas(data)
    this.wave = new HeldWave(this.atlas)
    this.bits = new Particles(random)
    this.chimneys = new Chimneys([], random)
  }

  // Recolouring is slow, skip what looks the same
  frame(camera: Camera, plan: Plan, level: number, hour: number) {
    const { from, to, share } = blendAt(hour)
    const light = lightAt(this.atlas.data, hour)
    this.wheel.frame(plan.land.wheel, wheelCare(level))
    const key = [from, to, share.toFixed(2), light.lamps.toFixed(2), camera.width, camera.height, camera.left, camera.top, level].join()
    if (key === this.dressed) return
    this.dressed = key
    this.light = light
    for (const layer of [this.atlas, this.sheets, this.wave, this.bits, this.wheel]) layer.relight(light)
    const far = FAR[plan.land.name]
    this.sky.frame({ ...camera, layout: { ...camera.layout, far: { ...camera.layout.far, orb: far.spire - 34 } } }, light)
    this.water.frame(camera, light, HORIZON + 62)
    this.mirror = makeSheet(camera.width, Math.max(1, HORIZON - camera.top))
    this.lit.frame(camera, light, (ctx, warm) => this.drawFloor(ctx, camera, plan, warm), plan.land.back - camera.top)
    const [stack] = this.atlas.marks('mill-0', 'stack') as [readonly [number, number]]
    this.chimneys = new Chimneys(level < SMOKE_FROM ? [] : [[plan.house[0] + stack[0], plan.house[1] + stack[1]]], this.random)
  }

  step(dt: number, plan: Plan, time: number, turning: boolean) {
    this.wave.step(dt)
    this.chimneys.step(dt, this.bits)
    this.bits.step(dt)
    this.notes.step(dt)
    this.drop -= dt
    if (!turning || !drips(time) || this.drop > 0) return
    this.drop = 0.7
    this.bits.ember(plan.land.wheel.x - 4, plan.land.wheel.y + 8)
  }

  private drawFloor(ctx: Ctx, { left, top }: Camera, { land }: Plan, warm: boolean) {
    this.atlas.draw(ctx, `floor-${land.name}`, land.left - left, land.back - FLOOR_LIFT - top, { warm })
  }

  draw(ctx: Ctx, shot: Shot) {
    const { camera, plan, time } = shot
    const { left, top } = camera
    this.drawFar(ctx, shot)
    this.atlas.draw(ctx, 'flats', -left, HORIZON + 6 - top)
    this.drawFloor(ctx, camera, plan, false)
    this.lit.draw(ctx, time)
    for (const { draw } of this.standing(ctx, shot).sort((a, b) => a.y - b.y)) draw()
    this.bits.draw(ctx, left, top, false)
    this.drawGlows(ctx, shot)
    this.bits.draw(ctx, left, top, true)
    this.notes.draw(ctx, left, top)
  }

  private drawFar(ctx: Ctx, { camera: { left, top }, plan, time }: Shot) {
    const { ctx: far } = this.mirror
    const ground = HORIZON - top
    const at = FAR[plan.land.name]
    this.sky.draw(far, this.atlas, time)
    this.wave.draw(far, at.wave - left, ground, time)
    this.atlas.draw(far, 'sail', Math.round(at.spire + 50 + ((time * 0.8 + 40) % 300)) - left, ground)
    if (at.cay) this.atlas.draw(far, 'cay', at.cay - left, ground)
    this.atlas.draw(far, 'spire', at.spire - left, ground)
    for (const [x, y] of this.atlas.marks('spire', 'window')) drawGlow(far, at.spire - left + x, ground + y, 11, FIRELIGHT, 0.35 + this.light.lamps * 0.65 * flicker(time, 2))
    ctx.drawImage(this.mirror.canvas, 0, 0)
    this.water.draw(ctx, this.mirror.canvas, time)
  }

  private lay(ctx: Ctx, { camera: { left, top, layout }, time }: Shot, sprite: string, x: number, y: number, flip = false) {
    this.atlas.drawLit(ctx, sprite, Math.round(x) - left, Math.round(y) - top, { flip, warmth: warmthAt(layout, this.light, x, y - 10) * flicker(time, x) })
  }

  private standing(ctx: Ctx, shot: Shot): Item[] {
    const { plan, level, hands, time, turning, camera } = shot
    const { land, house, beam, moth, keeper } = plan
    const { wheel, planks } = land
    const lay = (sprite: string, x: number, y: number, flip = false) => this.lay(ctx, shot, sprite, x, y, flip)
    const folk = (sprite: string, [x, y]: readonly [number, number], flip = false) => {
      drawShadow(ctx, x - camera.left, y - camera.top, 14, 3, css(this.light.ink.one[3]!), 0.4)
      lay(sprite, x, y, flip)
    }
    return [
      { y: house[1], draw: () => this.drawHouse(ctx, shot) },
      { y: beam.at[1], draw: () => lay(`${beam.sprite}-${level > 2 ? 'dressed' : 'bare'}`, ...beam.at) },
      { y: planks - 9, draw: () => { this.drawBelt(ctx, shot); lay(`trestle-${land.name}-back`, wheel.x + 17, wheel.y - 8) } },
      { y: planks - 8, draw: () => this.wheel.draw(ctx, camera.left, camera.top) },
      { y: planks - 6, draw: () => lay(`trestle-${land.name}-front`, wheel.x, wheel.y) },
      ...(shot.keepers ? [
        { y: moth[1], draw: () => folk(mothAt(time, turning), moth) },
        { y: keeper[1], draw: () => folk(keeperAt(time, turning), keeper, plan.keeperLooks < 0) },
      ] : []),
      ...plan.things.filter(standsAt(level)).map((thing) => ({ y: thing.y, draw: () => this.drawThing(ctx, shot, thing) })),
      ...(level > 3 ? plan.masts.map(([x, y], i) => ({ y, draw: () => this.drawMast(ctx, shot, x, y, i) })) : []),
      ...plan.stools.slice(0, shot.places).map(([x, y]) => ({ y: y - 1, draw: () => { drawShadow(ctx, x - camera.left, y - camera.top, 15, 3, css(this.light.ink.one[3]!), 0.34); lay('stool', x, y) } })),
      ...hands.map((hand) => ({ y: hand.y, draw: () => this.drawHand(ctx, shot, hand) })),
    ]
  }

  private drawThing(ctx: Ctx, shot: Shot, { sprite, x, y, flip, shade }: Thing) {
    const { camera: { left, top }, time } = shot
    if (shade) drawShadow(ctx, x - left, y - top + 1, shade[0], shade[1], css(this.light.ink.one[3]!), 0.34)
    if (sprite === 'weeds') return this.atlas.sway(ctx, sprite, x - left, y - top, 4, (part) => Math.sin(time * 1.1 + x + part * 1.4) * (1 - part) * 2)
    if (sprite === 'song-bell') return this.atlas.draw(ctx, sprite, x - left + Math.round(Math.sin(time * 1.3) * 1.2), shot.plan.beam.top + 10 - top)
    this.lay(ctx, shot, sprite, x, y, flip)
  }

  private drawHouse(ctx: Ctx, shot: Shot) {
    const { plan, level, time, camera: { left, top } } = shot
    const [x, y] = plan.house
    const name = `mill-${houseCare(level)}`
    this.lay(ctx, shot, name, x, y)
    this.drawWindows(ctx, shot, name)
    if (level > 4) {
      const [peak] = this.atlas.marks(name, 'peak') as [readonly [number, number]]
      const turned = Math.sin(time * 0.35) + Math.sin(time * 0.9) * 0.3
      this.atlas.draw(ctx, 'vane', x + peak[0] - left, y + peak[1] + 2 - top, { flip: turned < 0 })
    }
    plan.strings.filter(standsAt(level)).forEach(({ x: from, y: height }) => {
      this.atlas.sway(ctx, 'mill-bunting-short', from - left, height - top, 8, (part) => Math.sin(time * 2.2 - part * 9 + from) * Math.sin(part * Math.PI) * 1.6, { across: true })
    })
  }

  // Lamplight behind the panes, one by one as the mill wakes up
  private drawWindows(ctx: Ctx, { plan: { house: [x, y] }, level, camera: { left, top } }: Shot, name: string) {
    const { lamps, ink } = this.light
    if (lamps <= 0 || level < 2) return
    const marks = this.atlas.marks(name, 'panes')
    const [, bright, frame] = ink.pane.map((color) => css(color)) as [string, string, string]
    for (let i = 0; i < Math.min(marks.length / 2, level - 1); i++) {
      const [[px, py], [width, height]] = [marks[i * 2]!, marks[i * 2 + 1]!]
      const [wx, wy] = [x + px - left, y + py - top]
      if (i < 2) {
        ctx.globalAlpha = lamps * 0.8
        ctx.fillStyle = bright
        ctx.fillRect(wx, wy, width, height)
        ctx.fillStyle = frame
        ctx.fillRect(wx + Math.floor(width / 2), wy, 1, height)
        ctx.fillRect(wx, wy + Math.floor(height / 2), width, 1)
        ctx.globalAlpha = 1
      }
      drawGlow(ctx, wx + width / 2, wy + height / 2, 30, FIRELIGHT, lamps * 0.6)
    }
  }

  private drawMast(ctx: Ctx, shot: Shot, x: number, y: number, index: number) {
    const { camera: { left, top }, time } = shot
    this.lay(ctx, shot, 'flag-mast', x, y)
    const flap = (part: number) => Math.sin(time * 5 - part * 5) * part * 2.4
    PENNANTS.slice(0, shot.level > 4 ? 2 : 1).forEach((_, i) => this.atlas.sway(ctx, `pennant-${PENNANTS[(index + i) % 3]!}`, x + 1 - left, y - 82 + i * 18 - top, 3, flap, { across: true }))
  }

  // A rope from the axle to the house. It runs while the wheel turns
  private drawBelt(ctx: Ctx, { plan: { pulley: [px, py], land: { wheel } }, camera: { left, top } }: Shot) {
    const [ax, ay] = [wheel.x + 17, wheel.y - 8]
    const [dark, light] = [css(this.light.ink.one[3]!), css(this.light.ink.cloth[1]!)]
    const run = this.wheel.turn * 16
    for (const side of [-1, 1] as const) {
      const [from, to] = [[px, py + side * 7], [ax, ay + side * 11]] as const
      const steps = Math.abs(to[0] - from[0])
      for (let i = 0; i <= steps; i++) {
        const [x, y] = [Math.round(from[0] + i) - left, Math.round(from[1] + ((to[1] - from[1]) * i) / steps + Math.sin((i / steps) * Math.PI) * (side > 0 ? 5 : 2)) - top]
        ctx.fillStyle = dark
        ctx.fillRect(x, y, 1, 3)
        ctx.fillStyle = light
        const twist = (((i - side * run) % 6) + 6) % 6
        if (twist < 4) ctx.fillRect(x, y, 1, 2)
      }
    }
    this.drawPulley(ctx, px - left, py - top)
  }
  private drawPulley(ctx: Ctx, x: number, y: number) {
    const inks = [css(this.light.ink.one[3]!), css(this.light.ink.cloth[1]!), css(this.light.ink.cloth[3]!)]
    const turn = this.wheel.turn * 3
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const far = Math.hypot(dx, dy)
      if (far > 8.4) continue
      const spoke = Math.abs(Math.sin((Math.atan2(dy, dx) - turn) * 1.5)) * far
      const ink = far > 7.4 || (far > 2.6 && far < 5.4 && spoke > 1.6) ? 0 : far > 5.4 ? 1 : 2
      ctx.fillStyle = inks[ink]!
      ctx.fillRect(x + dx, y + dy, 1, 1)
    }
  }

  private drawHand(ctx: Ctx, shot: Shot, hand: Hand) {
    const { camera: { left, top, layout }, time } = shot
    const { shown } = hand.living
    drawKin(ctx, { id: hand.posted.being.id, x: hand.x, y: hand.y, z: hand.z, look: shown }, this.sheets, layout, this.light, left, top, time)
    hand.drawLoad((sprite, x, y) => this.lay(ctx, shot, sprite, x, y))
  }

  private drawGlows(ctx: Ctx, { plan, level, time, camera: { left, top, layout } }: Shot) {
    const { lamps } = this.light
    if (lamps <= 0) return
    layout.lamps.forEach(({ x, y, kind }, i) => kind === 'lamp' && drawGlow(ctx, x - left, y - top, 30, FIRELIGHT, lamps * flicker(time, i * 2)))
    if (level > 1) drawGlow(ctx, plan.house[0] - left, plan.house[1] - 30 - top, 46, FIRELIGHT, lamps * (0.3 + level * 0.08) * flicker(time))
  }

  // Dust and sparks while the mill puts on new clothes
  raise({ house, land: { wheel, planks } }: Plan) {
    for (let i = 0; i < 26; i++) {
      this.bits.puffOf(house[0] + (this.random() - 0.5) * 190, house[1] - this.random() * 120, 4)
      this.bits.puffOf(wheel.x + (this.random() - 0.5) * wheel.radius * 2, planks - this.random() * 90, 4)
    }
    for (let i = 0; i < 24; i++) this.bits.ember(house[0] + (this.random() - 0.5) * 180, house[1] - 60 - this.random() * 60)
  }
}
