import type { Atlas } from '../../hub/scene/atlas'
import { makeSheet, type Ctx, type Sheet } from '../../hub/scene/canvas'
import { drawGlow, FIRELIGHT, flicker } from '../../hub/scene/glow'
import type { Light } from '../../hub/scene/light'
import { Sky } from '../../hub/scene/sky'
import { HeldWave } from '../../hub/scene/wave'
import { COVE } from '../land'
import type { Camera, Lens } from './camera'
import { SETTING } from './setting'

// `x` is the place in the Cove where it stands in the middle of the view
const FAR = { wave: { x: 1240, near: 0.07 }, spire: { x: 2560, near: 0.1 }, cay: { x: 760, near: 0.12 }, hills: [{ x: 330, near: 0.42 }, { x: -90, near: 0.55 }] }
const ORB = 0.7

// Sky, wave and far land, everything that stands above the horizon
export class Backdrop {
  private readonly sky = new Sky()
  private readonly wave: HeldWave
  private sheet: Sheet = makeSheet(1, 1)
  private light!: Light

  constructor(private readonly atlas: Atlas) {
    this.wave = new HeldWave(atlas)
  }

  frame({ scale, width, height }: Lens, light: Light) {
    const top = Math.min(COVE.bottom - height, 60)
    const layout = { ...SETTING, far: { ...SETTING.far, orb: Math.round(width * ORB) } }
    this.light = light
    this.wave.relight(light)
    this.sky.frame({ scale, width, height, left: 0, top, layout }, light)
    this.sheet = makeSheet(width, COVE.horizon - top)
  }

  step(dt: number, tideBack: boolean) {
    if (!tideBack) this.wave.step(dt)
  }

  get canvas() { return this.sheet.canvas }

  paint({ left, lens: { width } }: Camera, time: number, tideBack: boolean) {
    const { ctx, canvas } = this.sheet
    const ground = canvas.height
    const across = ({ x, near }: { x: number; near: number }) => Math.round(width / 2 + (x - left - width / 2) * near)
    this.sky.draw(ctx, this.atlas, time)
    if (!tideBack) this.wave.draw(ctx, across(FAR.wave) - 200, ground, time)
    this.atlas.draw(ctx, 'sail', across(FAR.spire) + 60 + Math.round((time * 0.8) % 300), ground)
    this.atlas.draw(ctx, 'cay', across(FAR.cay), ground)
    const spire = across(FAR.spire)
    this.atlas.draw(ctx, 'spire', spire, ground)
    for (const [x, y] of this.atlas.marks('spire', 'window')) drawGlow(ctx, spire + x, ground + y, 11, FIRELIGHT, 0.35 + this.light.lamps * 0.65 * flicker(time, 2))
    for (const hill of FAR.hills) this.atlas.draw(ctx, 'hill', across(hill), ground + 2, { flip: hill.near > 0.5 })
  }

  draw(ctx: Ctx, { top }: Camera) {
    ctx.drawImage(this.sheet.canvas, 0, COVE.horizon - top - this.sheet.canvas.height)
  }
}
