import type { Role } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'
import { clamp, during, glide, type Ctx } from '../../../stage/canvas'
import { loadCreature, type CreatureArt } from '../../../stage/creature'
import { drawShadow } from '../../../stage/glow'
import { Performer, type Limelight } from '../../../stage/performer'
import type { GuestLook } from './cues'

// Inside the hollow, then in the light before it
const INSIDE = { x: 0, y: -13 }
const HOP = 26
const LEAVES = 0.42
// Out of the hollow between these shares
const [CROUCHES, HOPS, LANDS] = [0.58, 0.64, 0.84]
const HELLO: Record<Role, readonly ActName[]> = { Tanker: ['stamp'], Combat: ['feint'], Support: ['hello'] }

type Act = 'away' | 'arrive' | 'stay' | 'leave' | 'joy' | 'refuse' | 'wonder'
export type Beat = 'eyes' | 'land'

interface Place extends Limelight { x: number; y: number; lift: number; show: boolean }

export class Guest {
  look: GuestLook | null = null
  private art: CreatureArt | null = null
  private performer: Performer | null = null
  private act: Act = 'away'
  private age = 0
  private lasts = 1
  private told = new Set<Beat>()

  constructor(private readonly onBeat: (beat: Beat) => void) {}

  get inside() {
    return (this.act === 'arrive' && this.age / this.lasts < 0.72) || (this.act === 'leave' && this.age / LEAVES > 0.5)
  }
  get moving() {
    return this.act !== 'away' && (this.act !== 'stay' || (this.performer?.living.busy ?? false))
  }

  private invite(look: GuestLook) {
    const known = this.look?.id === look.id && this.look.sprite === look.sprite
    this.look = look
    if (known && this.performer) return
    this.art = null
    this.performer = new Performer({ form: look.sprite, seed: look.id }, { scene: { place: 'player' } })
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
  wonder = () => this.answer('wonder', 0.55, 'tilt')
  joy = () => this.answer('joy', 1.9, 'adore', 'twirl', 'nuzzle')
  refuse = () => this.answer('refuse', 0.9, 'feint', 'refuse')
  leave() {
    if (this.act !== 'away') this.begin('leave', LEAVES)
  }

  private answer(act: Act, lasts: number, ...acts: ActName[]) {
    this.begin(act, lasts)
    this.performer?.living.perform(...acts)
  }

  settle() {
    if (this.act === 'leave') this.act = 'away'
    else if (this.act !== 'away') this.begin('stay')
    this.performer?.settle()
  }

  step(dt: number) {
    this.age += dt
    const t = this.age / this.lasts
    if (this.act === 'arrive') {
      this.tell('eyes', t > 0.4)
      if (t > LANDS && !this.told.has('land') && this.look) this.performer?.living.perform(...HELLO[this.look.role])
      this.tell('land', t > LANDS)
    }
    this.move(t)
    this.performer?.step(dt)
    if (this.act === 'leave' && t >= 1) this.act = 'away'
    if (t >= 1 && ['arrive', 'joy', 'refuse', 'wonder'].includes(this.act)) this.begin('stay')
  }

  // Out of the hollow and back into it
  private move(t: number) {
    const living = this.performer?.living
    if (!living) return
    living.face(-1, this.act === 'leave')
    if (this.act === 'arrive' && t < LANDS) living.leap(t < HOPS ? during(t, CROUCHES, HOPS) * 0.07 : during(t, HOPS, LANDS))
    if (this.act === 'leave') living.leap(clamp(t))
  }

  private tell(beat: Beat, now: boolean) {
    if (!now || this.told.has(beat)) return
    this.told.add(beat)
    this.onBeat(beat)
  }

  // Where it is, and how much of it can be seen
  private place(): Place {
    const t = this.age / this.lasts
    if (this.act === 'arrive') {
      if (t < HOPS) return { ...INSIDE, lift: 0, dark: 1, show: t >= 0.52 }
      const hop = during(t, HOPS, LANDS)
      return { x: INSIDE.x * (1 - hop), y: INSIDE.y * (1 - hop), lift: hop < 1 ? Math.sin(hop * Math.PI) * HOP : 0, dark: clamp(1 - hop * 1.7), show: true }
    }
    if (this.act === 'leave') return { x: 0, y: INSIDE.y * t, lift: Math.sin(t * Math.PI) * 18, dark: clamp(t * 1.4), show: t < 0.95 }
    return { x: 0, y: 0, lift: 0, dark: 0, show: true }
  }

  // How bright the hollow is behind its shape
  get backlight() {
    if (this.act !== 'arrive') return 0
    const t = this.age / this.lasts
    return glide(during(t, 0.4, 0.58)) * (1 - glide(during(t, 0.78, 1)))
  }

  drawShadow(ctx: Ctx, x: number, y: number) {
    if (this.act === 'away' || this.inside || !this.performer?.here) return
    const { lift, x: dx, y: dy } = this.place()
    const { shown } = this.performer.living
    drawShadow(ctx, x + dx + shown.dx + 3, y + dy - 3, Math.max(14, 31 - (lift + shown.lift) * 0.5), 5, '#0a1a28', 0.46)
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.act === 'away' || !this.performer) return
    const { x: dx, y: dy, show, ...light } = this.place()
    if (show) this.performer.draw(ctx, x + dx, y + dy, light)
    else if (this.act === 'arrive' && this.age / this.lasts > 0.4) this.art?.drawEyes(ctx, x + dx, y + dy)
  }
}
