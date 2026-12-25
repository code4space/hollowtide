import type { Atlas } from './atlas'
import type { Camera } from './camera'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from './canvas'
import type { RGB } from './data'
import { LitFloor, warmthAt } from './glow'
import { HORIZON, QUAY_TOP, type Prop } from './layouts'
import { css, type Light } from './light'

const POOL = { rx: 50, ry: 12 }

const bendOf = (kind: Prop['bend'], time: number, x: number) => (part: number) =>
  kind === 'reeds' ? Math.sin(time * 1.1 + x + part * 1.4) * (1 - part) * 3 : Math.sin(time * 2.6 - part * 5) * part * 2.4

// Things that never walk: sand, quay, props, water in the pool
export class Scenery {
  private still: Sheet = makeSheet(1, 1)
  private readonly lit = new LitFloor()
  private camera!: Camera
  private light!: Light

  constructor(private readonly atlas: Atlas) {}

  frame(camera: Camera, light: Light) {
    this.camera = camera
    this.light = light
    const { layout, left, top } = camera
    const paint = (ctx: Ctx, warm: boolean) => {
      this.atlas.draw(ctx, 'quay', layout.quay - left, QUAY_TOP - top, { warm })
      for (const { name, x, y, flip } of layout.flat) this.atlas.draw(ctx, name, x - left, y - top, { flip, warm })
      ctx.drawImage(this.poolWater(warm).canvas, layout.pool.x - left - POOL.rx, layout.pool.y - top - POOL.ry)
      this.atlas.draw(ctx, 'pool', layout.pool.x - left, layout.pool.y - top, { warm })
    }
    this.still = makeSheet(camera.width, camera.height)
    paint(this.still.ctx, false)
    this.lit.frame(camera, light, paint, QUAY_TOP - top + 6)
  }

  private poolWater(warm: boolean) {
    const { sea } = this.light.ink
    const sheet = makeSheet(POOL.rx * 2, POOL.ry * 2)
    paintPixels(sheet, (x, y) => {
      if (Math.hypot((x - POOL.rx) / POOL.rx, (y - POOL.ry) / POOL.ry) > 1) return 0
      const [r, g, b] = sea[Math.min(sea.length - 1, Math.floor((y / POOL.ry) * 2 + bayer(x, y) * 1.2))]!
      return warm ? pack(Math.min(255, r + 70), g + 24, b) : pack(r, g, b)
    })
    return sheet
  }

  drawBeyond(ctx: Ctx, time: number, tide: boolean) {
    const { layout, left, top } = this.camera
    if (!tide) this.atlas.draw(ctx, 'flats', -left, HORIZON - top)
    for (const prop of layout.beyond) {
      if (tide && prop.tide === 'gone') continue
      const float = tide && prop.tide === 'float' ? Math.round(Math.sin(time * 0.9 + prop.x) * 1.2) : 0
      this.drawProp(ctx, prop, time, float)
    }
  }

  drawProp(ctx: Ctx, prop: Prop, time: number, lift = 0) {
    const { left, top } = this.camera
    const [x, y] = [prop.x - left, prop.y - top + lift]
    if (prop.bend) this.atlas.sway(ctx, prop.name, x, y, 5, bendOf(prop.bend, time, prop.x), { flip: prop.flip })
    else this.atlas.drawLit(ctx, prop.name, x, y, { flip: prop.flip, warmth: prop.y > QUAY_TOP + 8 ? warmthAt(this.camera.layout, this.light, prop.x, prop.y - 6) : 0 })
  }

  drawFloor(ctx: Ctx, time: number) {
    ctx.drawImage(this.still.canvas, 0, 0)
    this.lit.draw(ctx, time)
  }

  // Calls back with the water as the only place to draw
  drawPool(ctx: Ctx, time: number, mirror: () => void) {
    const x = this.camera.layout.pool.x - this.camera.left
    const y = this.camera.layout.pool.y - this.camera.top
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, y, POOL.rx, POOL.ry, 0, 0, 7)
    ctx.clip()
    ctx.globalAlpha = 0.34
    mirror()
    ctx.fillStyle = css(this.light.ink.one[0] as RGB)
    for (let i = 0; i < 9; i++) {
      const shine = Math.sin(time * (0.7 + (i % 3) * 0.23) + i * 2.1)
      if (shine < 0.2) continue
      ctx.globalAlpha = shine > 0.75 ? 0.75 : 0.35
      ctx.fillRect(Math.round(x - 38 + ((i * 29) % 76)), Math.round(y - 6 + ((i * 5) % 13)), Math.round(2 + shine * 6), 1)
    }
    ctx.restore()
    ctx.globalAlpha = 1
  }
}
