import { makeSheet, pack, type Ctx } from './canvas'
import { seeded } from '../../../life/random'

const [WIDTH, HEIGHT] = [26, 26]
const RAMP = [0, pack(120, 34, 40, 120), pack(190, 52, 40), pack(226, 84, 40), pack(247, 130, 48), pack(255, 178, 66), pack(255, 216, 108), pack(255, 246, 190)]
const TICK = 0.075

// Old trick: heat rises, wanders and cools
export class Fire {
  private readonly sheet = makeSheet(WIDTH, HEIGHT)
  private readonly image = this.sheet.ctx.createImageData(WIDTH, HEIGHT)
  private readonly pixels = new Uint32Array(this.image.data.buffer)
  private readonly heat = new Float32Array(WIDTH * HEIGHT)
  private readonly random = seeded(11)
  private wait = 0

  constructor() {
    for (let i = 0; i < 60; i++) this.burn()
  }

  step(dt: number) {
    this.wait += dt
    if (this.wait < TICK) return
    this.wait %= TICK
    this.burn()
  }

  private burn() {
    const { heat, random } = this
    for (let x = 0; x < WIDTH; x++) {
      const middle = 1 - Math.abs(x - (WIDTH - 1) / 2) / (WIDTH / 2)
      heat[(HEIGHT - 1) * WIDTH + x] = middle > 0.12 ? 0.45 + middle * 0.6 + random() * 0.25 : 0
    }
    for (let y = 0; y < HEIGHT - 1; y++) for (let x = 0; x < WIDTH; x++) {
      const drift = Math.floor(random() * 3) - 1
      const from = heat[(y + 1) * WIDTH + Math.min(WIDTH - 1, Math.max(0, x + drift))]!
      heat[y * WIDTH + x] = Math.max(0, from - random() * 0.115)
    }
    for (let i = 0; i < heat.length; i++) this.pixels[i] = RAMP[Math.min(RAMP.length - 1, Math.floor(heat[i]! * RAMP.length))]!
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }

  draw(ctx: Ctx, x: number, y: number) {
    ctx.drawImage(this.sheet.canvas, x - WIDTH / 2, y - HEIGHT)
  }
}
