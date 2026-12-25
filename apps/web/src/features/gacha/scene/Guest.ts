import type { Role } from '@hollowtide/contracts'
import { CreatureArt, loadCreature, POSES, type Look } from '../../../stage/creature'
import { clamp, during, glide, type Ctx } from '../../../stage/canvas'
import { drawShadow } from '../../../stage/glow'
import type { GuestLook } from './cues'

// Inside the hollow, then in the light before it
const INSIDE = { x: 0, y: -13 }
const HOP = 26
const LEAVES = 0.42
const HELLO: Record<Role, number> = { Tanker: POSES.windup, Combat: POSES.strike, Support: POSES.cast }

type Act = 'away' | 'arrive' | 'stay' | 'leave' | 'joy' | 'refuse' | 'wonder'
export type Beat = 'eyes' | 'land'

export class Guest {
  look: GuestLook | null = null
  private art: CreatureArt | null = null
  private act: Act = 'away'
  private age = 0
  private lasts = 1
  private told = new Set<Beat>()
  private rest = 0

  constructor(private readonly onBeat: (beat: Beat) => void) {}

  get inside() {
    return (this.act === 'arrive' && this.age / this.lasts < 0.72) || (this.act === 'leave' && this.age / LEAVES > 0.5)
  }
  get moving() {
    return this.act !== 'stay' && this.act !== 'away'
  }

  private invite(look: GuestLook) {
    if (this.look?.sprite === look.sprite && this.art) {
      this.look = look
      return
    }
    this.look = look
    this.art = null
    void loadCreature(look.sprite).then((art) => { if (this.look?.sprite === look.sprite) this.art = art }).catch(() => undefined)
  }

  private begin(act: Act, lasts = 1) {
    Object.assign(this, { act, lasts, age: 0 })
    this.told.clear()
  }

  arrive(look: GuestLook, lasts: number) {
    this.invite(look)
    this.begin('arrive', lasts)
  }
  stay(look: GuestLook) {
    const known = this.look?.id === look.id
    this.invite(look)
    if (!known || this.act === 'arrive' || this.act === 'wonder' || this.act === 'leave' || this.act === 'away') this.begin('stay')
  }
  wonder = () => this.begin('wonder', 0.55)
  joy = () => this.begin('joy', 1.9)
  refuse = () => this.begin('refuse', 0.9)
  leave() {
    if (this.act !== 'away') this.begin('leave', LEAVES)
  }

  settle() {
    if (this.act === 'leave') this.act = 'away'
    else if (this.act !== 'away') this.begin('stay')
  }

  step(dt: number) {
    this.age += dt
    this.rest += dt
    const t = this.age / this.lasts
    if (this.act === 'arrive') {
      this.tell('eyes', t > 0.4)
      this.tell('land', t > 0.84)
    }
    if (this.act === 'leave' && t >= 1) this.act = 'away'
    if (t >= 1 && ['arrive', 'joy', 'refuse', 'wonder'].includes(this.act)) this.begin('stay')
  }

  private tell(beat: Beat, now: boolean) {
    if (!now || this.told.has(beat)) return
    this.told.add(beat)
    this.onBeat(beat)
  }

  private idle(): number {
    return this.rest % 4.7 > 4.55 ? POSES.blink : Math.floor((this.rest / 1.2) * 6) % 6
  }

  // Where it is and what it does right now
  private pose(): Look & { x: number; y: number; lift: number; show: number } {
    const t = this.age / this.lasts
    const home = { x: 0, y: 0, lift: 0, show: 1, frame: this.idle() }
    if (this.act === 'arrive') {
      const inside = { ...home, ...INSIDE, wide: 0.94, tall: 0.94 }
      if (t < 0.52) return { ...inside, dark: 1, show: 0 }
      if (t < 0.64) return { ...inside, dark: 1, tall: 0.94 - glide(during(t, 0.58, 0.64)) * 0.08, show: 1 }
      const hop = during(t, 0.64, 0.84)
      if (hop < 1) return { ...home, x: INSIDE.x * (1 - hop), y: INSIDE.y * (1 - hop), lift: Math.sin(hop * Math.PI) * HOP, tall: 1.05 - hop * 0.05, dark: clamp(1 - hop * 1.7), frame: 0 }
      const land = during(t, 0.84, 1)
      return { ...home, tall: 1 - Math.sin(Math.min(1, land * 2.4) * Math.PI) * 0.12, wide: 1 + Math.sin(Math.min(1, land * 2.4) * Math.PI) * 0.08, frame: land > 0.3 && this.look ? HELLO[this.look.role] : 0 }
    }
    if (this.act === 'leave') return { ...home, y: INSIDE.y * t, lift: Math.sin(t * Math.PI) * 18, back: true, dark: clamp(t * 1.4), show: t < 0.95 ? 1 : 0 }
    if (this.act === 'joy') {
      const hop = (t * 2.6) % 1
      const jumping = t < 0.77
      return { ...home, lift: jumping ? Math.sin(hop * Math.PI) * 20 * (1 - t * 0.6) : 0, frame: jumping && hop < 0.8 ? POSES.cast : this.idle(), tall: jumping && hop > 0.86 ? 0.9 : 1, wide: jumping && hop > 0.86 ? 1.07 : 1 }
    }
    if (this.act === 'refuse') return { ...home, frame: t < 0.2 ? POSES.windup : t < 0.5 ? POSES.strike : t < 0.86 ? POSES.hurt : this.idle(), x: t > 0.5 && t < 0.86 ? Math.round(Math.sin(t * 70)) : 0 }
    if (this.act === 'wonder') return { ...home, lean: -Math.sin(Math.min(1, t) * Math.PI) * 0.09, tall: 1 - Math.sin(Math.min(1, t) * Math.PI) * 0.03 }
    return home
  }

  // How bright the hollow is behind its shape
  get backlight() {
    if (this.act !== 'arrive') return 0
    const t = this.age / this.lasts
    return glide(during(t, 0.4, 0.58)) * (1 - glide(during(t, 0.78, 1)))
  }

  drawShadow(ctx: Ctx, x: number, y: number) {
    if (this.act === 'away' || this.inside || !this.art) return
    const { lift, x: dx, y: dy } = this.pose()
    drawShadow(ctx, x + dx + 3, y + dy - 3, Math.max(14, 31 - lift * 0.5), 5, '#0a1a28', 0.46)
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.act === 'away' || !this.art) return
    const { x: dx, y: dy, lift, show, ...look } = this.pose()
    if (show) this.art.draw(ctx, x + dx, y + dy - lift, look)
    else if (this.act === 'arrive' && this.age / this.lasts > 0.4) this.art.drawEyes(ctx, x + dx, y + dy)
  }
}
