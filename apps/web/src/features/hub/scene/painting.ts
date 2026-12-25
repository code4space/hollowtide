import { Atlas } from './atlas'
import { blendAt, css, lightAt, type Light } from './light'
import type { Camera } from './camera'
import { makeSheet, type Ctx, type Sheet } from './canvas'
import { drawCast, type Shot } from './cast'
import { drawKin, emit } from './crewView'
import type { Shown } from './motion'
import type { SceneData } from './data'
import { Ferry } from './ferry'
import { Fire } from './fire'
import { drawFlags } from './flags'
import { drawForeground } from './foreground'
import { drawGlow, FIRELIGHT, flicker, MOONLIGHT, warmthAt } from './glow'
import { Gulls } from './gulls'
import { KinSheets } from './kinSheets'
import { FLOOR_EDGE, HORIZON, QUAY_TOP } from './layouts'
import { Particles } from './particles'
import { drawPointer } from './pointer'
import type { Random } from '../../../life/random'
import { Scenery } from './scenery'
import { Sky } from './sky'
import { Chimneys, TOWN_FOOT, Windows } from './town'
import { Water } from './water'
import { HeldWave } from './wave'

const POOL_REACH = 26

// Every layer of the picture, and its weather
export class Painting {
  readonly atlas: Atlas
  readonly sheets = new KinSheets()
  readonly scenery: Scenery
  readonly windows: Windows
  readonly fire = new Fire()
  readonly gulls: Gulls
  readonly bits: Particles
  light!: Light
  private readonly sky = new Sky()
  private readonly water = new Water()
  private readonly wave: HeldWave
  private readonly ferry: Ferry
  private chimneys: Chimneys
  private mirror: Sheet = makeSheet(1, 1)
  private dressed = ''
  private embers = 0
  private before = new Map<string, Shown>()

  constructor(data: SceneData, private readonly random: Random) {
    this.atlas = new Atlas(data)
    this.wave = new HeldWave(this.atlas)
    this.scenery = new Scenery(this.atlas)
    this.windows = new Windows(this.atlas)
    this.ferry = new Ferry(this.atlas, this.windows)
    this.gulls = new Gulls(random)
    this.bits = new Particles(random)
    this.chimneys = new Chimneys([], random)
  }

  frame({ layout, left, width }: Camera) {
    const { town, ferry } = layout
    this.gulls.frame(layout.name === 'wide' ? 3 : 2, left, left + width)
    this.bits.clear()
    this.chimneys = new Chimneys([
      ...(town === null ? [] : this.atlas.marks('town', 'chimneys').map(([x, y]) => [x + town, y + TOWN_FOOT] as const)),
      ...this.atlas.marks('ferry-back', 'stack').map(([x, y]) => [x + ferry.x, y + ferry.y] as const),
    ], this.random)
  }

  // Recolouring is slow, skip what looks the same
  relight(camera: Camera, hour: number) {
    this.light = lightAt(this.atlas.data, hour)
    const { from, to, share } = blendAt(hour)
    const { width, height, left, top } = camera
    const key = [from, to, share.toFixed(2), this.light.lamps.toFixed(2), width, height, left, top].join()
    if (key === this.dressed) return
    this.dressed = key
    for (const layer of [this.atlas, this.sheets, this.wave, this.bits]) layer.relight(this.light)
    this.sky.frame(camera, this.light)
    this.scenery.frame(camera, this.light)
    this.water.frame(camera, this.light, QUAY_TOP + 12)
    this.mirror = makeSheet(width, Math.max(1, HORIZON - top))
  }

  step(dt: number, { left, width, layout }: Camera, kin: readonly Shown[], time: number, tide: boolean) {
    for (const one of kin) emit(one, this.before.get(one.id), this.bits)
    this.before = new Map(kin.map((one) => [one.id, one]))
    if (!tide) this.wave.step(dt)
    this.fire.step(dt)
    this.chimneys.step(dt, this.bits)
    this.embers -= dt
    if (this.embers < 0) {
      this.embers = 0.5 + this.random() * (this.light.lamps > 0.5 ? 0.5 : 1.6)
      this.bits.ember(layout.fire.x + (this.random() - 0.5) * 12, layout.fire.y - 22)
    }
    this.bits.step(dt)
    const [bell] = this.atlas.marks('cay', 'bell')
    const perches = layout.beyond.flatMap(({ name, x, y }) => this.atlas.marks(name, 'perch').map(([px, py]) => ({ x: x + px, y: y + py })))
    this.gulls.step(dt, time, left, left + width, perches, bell && layout.far.cay !== null ? { x: layout.far.cay + bell[0], y: HORIZON + bell[1] } : null)
  }

  draw(ctx: Ctx, shot: Shot) {
    const { atlas, light } = this
    const { time, tide, camera } = shot
    const { left, top, layout } = camera
    this.drawFar(shot)
    ctx.drawImage(this.mirror.canvas, 0, 0)
    this.water.draw(ctx, this.mirror.canvas, time)
    this.gulls.drawFar(ctx, left, top, css(light.ink.smoke[0]!))
    this.scenery.drawBeyond(ctx, time, tide)
    if (layout.town !== null) {
      atlas.draw(ctx, 'town', layout.town - left, TOWN_FOOT - top)
      this.windows.draw(ctx, 'town', layout.town - left, TOWN_FOOT - top, light, time)
    }
    drawFlags(ctx, atlas, layout, left, top, time, tide)
    this.ferry.draw(ctx, layout, light, left, top, time, tide)
    this.gulls.draw(ctx, atlas, left, top, time)
    this.scenery.drawFloor(ctx, time)
    this.scenery.drawPool(ctx, time, () => {
      for (const kin of shot.kin) if (kin.place === 'pool' || Math.abs(kin.y - layout.pool.y) < POOL_REACH) drawKin(ctx, kin, this.sheets, layout, light, left, top, time, true)
    })
    for (const { x, y } of shot.spare) atlas.drawLit(ctx, 'cushion', x - left, y - top - 4, { warmth: warmthAt(layout, light, x, y) })
    drawCast(ctx, this, shot)
    this.bits.draw(ctx, left, top, false)
    this.drawGlows(ctx, shot)
    this.bits.draw(ctx, left, top, true)
    if (shot.pointed) drawPointer(ctx, layout, shot.pointed, left, top, time)
    drawForeground(ctx, atlas, camera, FLOOR_EDGE - top, time)
  }

  private drawFar({ time, tide, camera: { left, top, layout: { far } } }: Shot) {
    const { ctx } = this.mirror
    const ground = HORIZON - top
    this.sky.draw(ctx, this.atlas, time)
    if (!tide) this.wave.draw(ctx, far.wave - left, ground, time)
    this.atlas.draw(ctx, 'sail', Math.round(far.spire + 40 + ((time * 0.8 + 40) % 300)) - left, ground)
    if (far.cay !== null) this.atlas.draw(ctx, 'cay', far.cay - left, ground)
    this.atlas.draw(ctx, 'spire', far.spire - left, ground)
    for (const [x, y] of this.atlas.marks('spire', 'window')) drawGlow(ctx, far.spire - left + x, ground + y, 11, FIRELIGHT, 0.35 + this.light.lamps * 0.65 * flicker(time, 2))
  }

  private drawGlows(ctx: Ctx, { kin, time, camera: { left, top, layout } }: Shot) {
    const { lamps } = this.light
    drawGlow(ctx, layout.fire.x - left, layout.fire.y - top - 14, 46, FIRELIGHT, (0.25 + lamps * 0.6) * flicker(time))
    if (lamps <= 0) return
    layout.lamps.forEach(({ x, y, kind }, i) => kind === 'lamp' && drawGlow(ctx, x - left, y - top, 30, FIRELIGHT, lamps * flicker(time, i * 2)))
    for (const { x, y, z, habit } of kin) if (habit.glow) drawGlow(ctx, x - left, y - z - top - 46, 52, habit.glow === 'cold' ? MOONLIGHT : FIRELIGHT, lamps * (0.5 + Math.sin(time * 2) * 0.12))
  }
}
