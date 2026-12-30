import { seeded, seedOf } from '../../../life/random'
import { frame, type Camera } from '../../hub/scene/camera'
import { makeSheet, type Ctx } from '../../hub/scene/canvas'
import type { SceneData } from '../../hub/scene/data'
import { MillCrew } from './crew'
import type { Posted } from './hand'
import { Painter } from './painter'
import { PLANS, settingOf, type Plan } from './plan'
import { MillSounds } from './sounds'

export interface MillState { level: number; places: number; hour: number }
export interface View { width: number; height: number; inset: number }
// A place on the page, from the feet up to the head
export interface OnPage { x: number; feet: number; head: number }

const LONGEST = 0.1
const PORCH = { width: 360, height: 128, left: 130 }

// Who works at the mill, and the picture of it
export class MillStage {
  camera: Camera | null = null
  plan: Plan = PLANS.wide
  calm = false
  private readonly ctx: Ctx
  private readonly painter: Painter
  private readonly crew: MillCrew
  private readonly sounds = new MillSounds()
  private state: MillState = { level: 1, places: 1, hour: 12 }
  private view: View = { width: 0, height: 0, inset: 0 }
  private time = 0
  private invited = 0

  constructor(private readonly canvas: HTMLCanvasElement, data: SceneData) {
    this.ctx = canvas.getContext('2d')!
    this.painter = new Painter(data, seeded(seedOf('the tide mill')))
    this.crew = new MillCrew({
      sheets: this.painter.sheets, bits: this.painter.bits, panOf: this.panOf,
      sing: (x, y, element) => {
        this.painter.notes.add(x, y, element)
        this.sounds.sing(this.panOf(x))
      },
    })
  }

  private panOf = (x: number) => (this.camera ? Math.max(-1, Math.min(1, ((x - this.camera.left) / this.camera.width) * 2 - 1)) : 0)

  get scale() { return this.camera?.scale ?? 1 }

  set(state: MillState) {
    this.state = state
    this.look()
  }
  frame(view: View) {
    this.view = view
    this.look()
  }

  private look() {
    const { width, height, inset } = this.view
    if (!width || !height) return
    const camera = frame(width, height, inset)
    const plan = PLANS[camera.layout.name]
    const moved = plan !== this.plan || !this.camera
    this.plan = plan
    this.camera = { ...camera, layout: settingOf(plan, this.state.level) }
    this.canvas.style.width = `${camera.width * camera.scale}px`
    if (this.canvas.width !== camera.width || this.canvas.height !== camera.height) {
      Object.assign(this.canvas, { width: camera.width, height: camera.height })
      this.ctx.imageSmoothingEnabled = false
    }
    this.painter.frame(this.camera, plan, this.state.level, this.state.hour)
    if (moved) this.crew.settle(plan)
  }

  async invite(posted: readonly Posted[]) {
    const turn = ++this.invited
    await Promise.all(posted.map(({ being }) => this.painter.sheets.load(being)))
    // Slow pictures of an older list
    if (turn !== this.invited) return
    this.painter.sheets.keep(posted.map(({ being }) => being.id))
    this.crew.invite(posted, this.plan, this.calm)
  }

  step(seconds: number) {
    const dt = Math.min(LONGEST, Math.max(0, seconds))
    this.time += dt
    this.painter.wheel.turn -= this.crew.step(dt, this.plan, this.calm) / this.plan.land.wheel.radius
    this.painter.step(this.calm ? 0 : dt, this.plan, this.time, this.crew.turning)
    this.sounds.follow({ time: this.time, rolling: this.crew.rolling, calm: this.calm, moth: this.panOf(this.plan.moth[0]), keeper: this.panOf(this.plan.keeper[0]) })
  }

  // Nothing turns where nobody looks
  leave() {
    this.sounds.stop()
  }

  draw() {
    const { camera, plan, crew: { hands, turning }, time, state: { level, places } } = this
    if (camera) this.painter.draw(this.ctx, { camera, plan, level, places, hands, time: this.calm ? 2 : time, turning, keepers: true })
  }

  // The yard without anybody, for a show in front of it
  porch(): string | null {
    const { camera, plan, time, state: { level } } = this
    if (!camera) return null
    const [whole, part] = [makeSheet(camera.width, camera.height), makeSheet(Math.min(camera.width, PORCH.width), PORCH.height)]
    this.painter.draw(whole.ctx, { camera, plan, level, places: 0, hands: [], time, turning: false, keepers: false })
    const left = Math.max(0, Math.min(camera.width - part.canvas.width, plan.house[0] - PORCH.left - camera.left))
    part.ctx.drawImage(whole.canvas, -left, -(plan.porch - PORCH.height - camera.top))
    return part.canvas.toDataURL()
  }

  celebrate() {
    if (!this.calm) this.painter.raise(this.plan)
    for (const { living, stage } of this.crew.hands) if (stage === 'waits') living.perform('cheer')
  }

  private toPage(x: number, y: number) {
    const { left, top, scale } = this.camera!
    return [(x - left) * scale, (y - top) * scale] as const
  }
  handOnPage(id: string): OnPage | null {
    const hand = this.camera && this.crew.hands.find((one) => one.id === id)
    if (!hand) return null
    const [x, feet] = this.toPage(hand.x, hand.y - hand.z)
    return { x, feet, head: feet - hand.height * this.scale }
  }
  stoolOnPage(index: number): OnPage | null {
    const stool = this.plan.stools[index]
    if (!this.camera || !stool) return null
    const [x, feet] = this.toPage(...stool)
    return { x, feet, head: feet - 26 * this.scale }
  }
}
