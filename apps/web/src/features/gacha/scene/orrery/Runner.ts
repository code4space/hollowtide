import { clamp, during, glide, type Ctx, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { chance, dot } from '../../../../stage/strokes'
import type { View } from '../../../../stage/view'
import { BREATH } from '../../show/script'
import { drawStar } from './arrivals'

const { sin, cos, PI, round, floor, abs, max, min } = Math

// Shares of the turn: the whole works run wild, stop, and every star goes out
const STOPS = BREATH.dark
const OUT = [STOPS + 0.02, 0.4] as const
// A small light bounces through the dark, all alone
const BALL = [0.36, BREATH.drop] as const
// Then something made of stars comes after it
const CHASE = [0.6, 0.99] as const
const GOLD = { ink: '#ffd878', pale: '#ffffff', glow: [124, 92, 60] } as const
const STRIDES = 3.5

// A dog of stars, in dots from the middle of its back. Strides count its steps
type Joint = readonly [name: string, spot: Spot]
export function dogAt(strides: number): { joints: readonly Joint[]; lines: readonly (readonly [number, number])[] } {
  const swing = strides * PI * 2
  const bounce = sin(swing * 2) * 1.6
  const leg = ([hx, hy]: Spot, phase: number, knee: number): [Spot, Spot] => {
    const angle = sin(swing + phase) * 0.95
    const bent: Spot = [hx + sin(angle) * 9, hy + 5 + cos(angle) * 7]
    const lower = angle * 1.15 + (cos(swing + phase) > 0 ? knee : knee * 0.2)
    return [bent, [bent[0] + sin(lower) * 9, bent[1] + cos(lower) * 9]]
  }
  const [shoulder, hip]: [Spot, Spot] = [[17, bounce], [-17, -bounce]]
  const [nearFront, farFront] = [leg(shoulder, 0, -0.9), leg([14, bounce], 0.7, -0.9)]
  const [nearBack, farBack] = [leg(hip, PI, 0.9), leg([-14, -bounce], PI + 0.7, 0.9)]
  const wag = sin(swing * 3) * 4
  const joints: Joint[] = [
    ['shoulder', shoulder], ['hip', hip], ['neck', [23, bounce - 7]], ['head', [27, bounce - 16]], ['nose', [42, bounce - 9]], ['ear', [19 - abs(cos(swing * 2)) * 4, bounce - 9 - abs(cos(swing * 2)) * 6]], ['tail', [-27, -7 - bounce]], ['tip', [-36, -18 + wag]],
    ['knee', nearFront[0]], ['paw', nearFront[1]], ['knee', farFront[0]], ['paw', farFront[1]], ['knee', nearBack[0]], ['paw', nearBack[1]], ['knee', farBack[0]], ['paw', farBack[1]], ['chin', [32, bounce - 4]], ['brow', [34, bounce - 16]], ['chest', [15, bounce + 9]], ['belly', [-12, 5 - bounce]],
  ]
  // A broad head with a soft ear, and a deep chest
  return { joints, lines: [[1, 0], [0, 2], [2, 3], [3, 17], [17, 4], [4, 16], [16, 2], [3, 5], [0, 18], [18, 19], [19, 1], [1, 6], [6, 7], [0, 8], [8, 9], [0, 10], [10, 11], [1, 12], [12, 13], [1, 14], [14, 15]] }
}

// The sky gives way: everything stops, nothing makes a sound, and one star is thrown
export class Runner {
  // Over the dome, share runs through the whole turn
  draw(ctx: Ctx, view: View, share: number, time: number) {
    if (share >= 1) return
    this.drawFlicker(ctx, view, share, time)
    if (share < STOPS) return
    const lit = during(share, 0.96, 1)
    ctx.globalAlpha = 1 - lit
    ctx.fillStyle = '#05040f'
    ctx.fillRect(0, 0, view.width, view.height)
    ctx.globalAlpha = 1
    this.drawStars(ctx, view, share, time)
    this.drawBall(ctx, view, share, time)
    this.drawDog(ctx, view, share, time)
  }

  // Never more than three flashes a second
  private drawFlicker(ctx: Ctx, view: View, share: number, time: number) {
    const wild = during(share, 0.04, STOPS)
    if (share >= STOPS || chance(floor(time * 5), 5) > wild * 0.55) return
    ctx.globalAlpha = 0.25 + wild * 0.45
    ctx.fillStyle = '#05040f'
    ctx.fillRect(0, 0, view.width, view.height)
    ctx.globalAlpha = 1
  }

  // They go out one after the other, and come back once somebody runs among them
  private drawStars(ctx: Ctx, view: View, share: number, time: number) {
    const count = round((view.width * view.height) / 420)
    const back = during(share, 0.7, 0.92)
    for (let i = 0; i < count; i++) {
      const own = chance(i, 11)
      const isOut = share > OUT[0] + (OUT[1] - OUT[0]) * own
      if (isOut && back <= chance(i, 12)) continue
      const [x, y] = [round(chance(i, 13) * view.width), round(chance(i, 14) * view.height)]
      ctx.globalAlpha = 0.5 + sin(time * 3 + i) * 0.4
      ctx.fillStyle = i % 7 ? '#d9d0ff' : '#ffe9b8'
      ctx.fillRect(x, y, own > 0.94 ? 2 : 1, own > 0.94 ? 2 : 1)
    }
    ctx.globalAlpha = 1
  }

  private groundOf = ({ height, tall }: View) => height * (tall ? 0.6 : 0.7)
  // Three bounces across the page, like a ball that somebody has thrown
  private ballAt(view: View, share: number): Spot {
    const p = during(share, ...BALL) * 0.62 + during(share, BALL[1], 1) * 0.5
    const hop = p * 4.6
    const high = view.height * (view.tall ? 0.3 : 0.46) * 0.62 ** floor(hop)
    return [view.width * (-0.04 + p * 1.02), this.groundOf(view) - abs(sin(hop * PI)) * high]
  }
  private drawBall(ctx: Ctx, view: View, share: number, time: number) {
    if (share < BALL[0]) return
    for (let i = 24; i > 0; i--) {
      const [x, y] = this.ballAt(view, max(BALL[0], share - i * 0.004))
      ctx.globalAlpha = (1 - i / 24) * 0.7
      dot(ctx, x, y, i < 8 ? 2 : 1, i % 2 ? GOLD.ink : GOLD.pale)
    }
    ctx.globalAlpha = 1
    const [x, y] = this.ballAt(view, share)
    drawStar(ctx, x, y, 5, { ...GOLD, glow: [...GOLD.glow] }, time)
  }

  private drawDog(ctx: Ctx, view: View, share: number, time: number) {
    const p = during(share, ...CHASE)
    if (p <= 0) return
    const size = view.tall ? 1.7 : 2.5
    const wide = 60 * size
    const run = p * STRIDES
    const x = -wide + glide(p) * (view.width + wide * 2) * 0.86
    const y = this.groundOf(view) - 26 * size - abs(sin(run * PI * 2)) * 10 * size
    const { joints, lines } = dogAt(run)
    const place = (index: number): Spot => { const [jx, jy] = joints[index]![1]; return [x + jx * size, y + jy * size] }
    drawGlow(ctx, x, y, round(46 * size), [34, 30, 92], 0.9)
    this.drawTail(ctx, x - 40 * size, y - 16 * size, size, time)
    for (const [from, to] of lines) {
      const [a, b] = [place(from), place(to)]
      const steps = round(max(abs(b[0] - a[0]), abs(b[1] - a[1])))
      for (let i = 0; i <= steps; i++) {
        ctx.globalAlpha = i % 3 === 2 ? 0.25 : 0.85
        dot(ctx, a[0] + ((b[0] - a[0]) * i) / max(1, steps), a[1] + ((b[1] - a[1]) * i) / max(1, steps), 1, '#8f9cff')
      }
    }
    ctx.globalAlpha = 1
    joints.forEach(([name], i) => {
      const [px, py] = place(i)
      const large = name === 'nose' || name === 'shoulder' || name === 'hip' || name === 'tip'
      drawStar(ctx, px, py, large ? 3 : 1.6, { ink: '#c4ccff', pale: '#ffffff', glow: [40, 40, 104] }, time + i)
    })
  }
  private drawTail(ctx: Ctx, x: number, y: number, size: number, time: number) {
    for (let i = 0; i < 150; i++) {
      const back = i / 150
      ctx.globalAlpha = clamp(1 - back) * 0.8
      dot(ctx, x - back * 130 * size, y + sin(back * 7 - time * 6) * 8 * back * size + (chance(i, 2) - 0.5) * (4 + back * 26) * size, min(3, 1 + floor((1 - back) * 3)), i % 4 ? '#8f9cff' : '#fff0c4')
    }
    ctx.globalAlpha = 1
  }
}
