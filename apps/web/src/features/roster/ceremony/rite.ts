import type { Element } from '@hollowtide/contracts'
import { css, makeSheet, type Ctx } from '../../diorama/canvas'
import { AT_REST, type Shown } from '../../../life/body'
import { F } from '../../../life/frames'
import { loadKin, type Kin } from '../../diorama/kin'
import { drawHalo } from '../../diorama/light'
import { paintDusk, paintPlace } from './backdrop'
import type { RiteFrame } from './frame'
import { LOOKS, type ElementLook } from '../../../stage/looks'
import { finaleOf, type Finale } from './finale'
import { FACE_TO_FACE, meetingAt, type Meeting } from './prologue'
import { LightBody, loadForm, type Form } from './silhouette'
import { hoop, shockwave, type Air } from '../../../stage/strokes'
import { BEATS, during, momentAt, type Moment } from './timeline'
import { drawRipples, Water, WATER_GLOW } from './water'

export interface Actor { sprite: string; element: Element; great?: boolean }
interface Role { kin: Kin; form: Form; place: HTMLCanvasElement }

const between = (from: number, to: number, share: number) => from + (to - from) * share
const PROUD = { from: 1, to: 1.75 }
const APART = { most: 40, share: 0.21 }
const UPRIGHT_LIGHT = { form: 1, cover: 1, leaving: false, wide: 1, tall: 1 }
const CALM_RITE = { ...momentAt(60), t: 60 }

async function cast({ sprite, element }: Actor, frame: RiteFrame, look: ElementLook): Promise<Role> {
  const [kin, form, place] = await Promise.all([loadKin(sprite, element), loadForm(sprite), paintPlace(element, frame, look.dusk)])
  return { kin, form, place }
}

// Same moment, same picture
export class Rite {
  private readonly light: LightBody
  private readonly dusk: HTMLCanvasElement
  // Only great changes begin at the water
  private readonly water: Water | null
  private readonly mirror: LightBody
  private readonly finale: Finale | null

  private constructor(readonly frame: RiteFrame, readonly look: ElementLook, private readonly old: Role, private readonly young: Role, { great = false, sprite }: Actor) {
    this.light = new LightBody(old.form, young.form, look.glow)
    this.dusk = paintDusk(frame, look.dusk)
    this.water = great ? new Water(frame, old.place) : null
    this.mirror = new LightBody(young.form, young.form, WATER_GLOW)
    this.finale = great ? finaleOf(sprite) : null
  }

  static async open(from: Actor, to: Actor, frame: RiteFrame) {
    const look = LOOKS[to.element]
    const [old, young] = await Promise.all([cast(from, frame, look), cast(to, frame, look)])
    const rite = new Rite(frame, look, old, young, to)
    // Every halo and stamp is made before the first breath
    const { ctx } = makeSheet(frame.width, frame.height)
    for (const t of [0.6, BEATS.swap, BEATS.hold, BEATS.land + 0.05, BEATS.land + 0.5]) rite.draw(ctx, momentAt(t))
    if (to.great) rite.drawPrologue(ctx, 2)
    return rite
  }

  private airOf(ctx: Ctx, moment: Moment): Air {
    const { width, height, x, y } = this.frame
    const share = moment.after >= 0 ? 1 : moment.form
    const wide = between(this.old.form.width, this.young.form.width, share)
    return {
      ctx, width, height, x, y, moment,
      half: Math.min(44, Math.max(22, wide / 2)),
      tall: Math.max(38, between(this.old.form.height, this.young.form.height, share)),
      plenty: width < 170 ? 0.62 : 1,
    }
  }

  private stillOf({ still }: Finale): Moment {
    return { ...CALM_RITE, t: BEATS.land + still, after: still }
  }

  private stanceAt({ t, after, wide, tall, lift }: Moment): Shown {
    const rest = { ...AT_REST, lift: Math.round(lift), wide, tall }
    if (after < 0) return { ...rest, frame: t < 0.5 ? Math.floor(t * 4.6) % 6 : 0 }
    if (after > PROUD.from && after < PROUD.to) {
      const hop = Math.sin(((after - PROUD.from) / 0.36) * Math.PI)
      return { ...rest, frame: F.joy, lift: after < PROUD.from + 0.36 ? Math.round(hop * 7) : 0, wide: 1, tall: 1 }
    }
    return { ...rest, frame: after < PROUD.to ? 0 : Math.floor(after * 4.6) % 6, ...(after > 1 ? { wide: 1, tall: 1 } : {}) }
  }

  private drawBody(ctx: Ctx, moment: Moment) {
    const { x, y } = this.frame
    const { after, light, colour, form, lift, wide, tall, t } = moment
    const landed = after >= 0
    if (landed || light < 1) {
      ctx.save()
      // Still water keeps the secret until the colours are back
      if (light > 0.2 && colour < 1) {
        ctx.beginPath()
        ctx.rect(0, 0, this.frame.width, y + 9)
        ctx.clip()
      }
      (landed ? this.young : this.old).kin.draw(ctx, x, y, this.stanceAt(moment))
      ctx.restore()
    }
    this.light.draw(ctx, x, y - Math.round(lift), { form: landed ? 1 : form, cover: landed ? 1 - colour : light, leaving: landed, time: t, wide, tall })
  }

  // The two of them over still water, seconds since it began
  drawPrologue(ctx: Ctx, t: number) {
    this.drawMeeting(ctx, meetingAt(t))
  }

  private drawMeeting(ctx: Ctx, { t, glide, rise, own, other, walking, passed, within }: Meeting) {
    const { width, height, x, y } = this.frame
    const apart = Math.min(APART.most, width * APART.share)
    const [ownX, otherX] = [Math.round(x + own * apart), Math.round(x + (rise > 0 ? other : own + (other - own) * glide) * apart)]
    const bob = walking ? Math.abs(Math.sin(t * 9)) * 2 : 0
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.old.place, 0, 0)
    this.water?.draw(ctx, t)
    ctx.fillStyle = css(this.look.dusk, 0.34)
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(this.dusk, 0, 0)
    this.drawMirrored(ctx, otherX, t, 0.85 - rise * 0.45)
    drawRipples(ctx, ownX, y, t, walking ? 0.8 : 0.35)
    drawRipples(ctx, otherX, y, t + 0.4, glide > 0 ? 0.9 : 0)
    if (rise > 0) this.drawRisen(ctx, otherX, rise, bob, t)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, width, y + 7)
    ctx.clip()
    const frame = walking ? F.walk[Math.floor(t * 8) % F.walk.length]! : Math.floor(t * 4.6) % 6
    this.old.kin.draw(ctx, ownX, y, { ...AT_REST, frame, flip: !passed, lift: bob })
    ctx.restore()
    drawHalo(ctx, x, y - 34, 84, this.look.halo, within)
  }

  // What the water shows is already the later form
  private drawMirrored(ctx: Ctx, x: number, time: number, strength: number) {
    ctx.save()
    ctx.globalAlpha = strength
    ctx.translate(Math.round(x + Math.sin(time * 1.7) * 1.5), this.frame.y + 2)
    ctx.scale(1, -1)
    this.mirror.draw(ctx, 0, 0, { ...UPRIGHT_LIGHT, time })
    ctx.restore()
  }

  private drawRisen(ctx: Ctx, x: number, rise: number, bob: number, time: number) {
    const { width, y } = this.frame
    drawHalo(ctx, x, y - 34, 78, this.look.halo, rise * 0.5)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, width, y + 1)
    ctx.clip()
    this.mirror.draw(ctx, x, y + Math.round((1 - rise) * this.young.form.height - bob), { ...UPRIGHT_LIGHT, time })
    ctx.restore()
  }

  // Three rings more, and light that stands up into the sky
  private drawGrand({ ctx, x, y, width, moment: { t, after } }: Air) {
    const pillar = after < 0 ? during(t, BEATS.hold, BEATS.land) : Math.max(0, 1 - after / 0.5)
    for (const [share, alpha] of [[1, 0.16], [0.6, 0.22], [0.28, 0.4]] as const) {
      const half = Math.round(30 * share * pillar)
      ctx.fillStyle = css(this.look.glow.edge, alpha * pillar)
      if (half) ctx.fillRect(Math.round(x) - half, 0, half * 2, y)
    }
    if (after < 0) return
    for (let ring = 0; ring < 3; ring++) {
      const share = during(after, ring * 0.22, ring * 0.22 + 1.3)
      if (share > 0 && share < 1) hoop({ ctx }, x, y + 2, 14 + share * width * 0.55, css(this.look.glow.rim), { alpha: (1 - share) * 0.9, size: share < 0.4 ? 2 : 1 })
    }
  }

  draw(ctx: Ctx, plain: Moment) {
    const moment = { ...plain, ...this.finale?.body?.(plain) }
    const { width, height, x, y } = this.frame
    const { after, veil, shake, light, hold, t } = moment
    const { look } = this
    const air = this.airOf(ctx, moment)
    const middle = y - air.tall * 0.5 - moment.lift
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage((after >= 0 ? this.young : this.old).place, 0, 0)
    const wet = this.water !== null && after < 0
    if (wet) this.water?.draw(ctx, t)
    ctx.fillStyle = css(look.dusk, wet ? Math.max(0.34, veil) : veil)
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = wet ? 1 : Math.min(1, 0.35 + veil * 0.8)
    ctx.drawImage(this.dusk, 0, 0)
    ctx.globalAlpha = 1
    ctx.translate(Math.round(Math.sin(t * 61) * shake * 0.6), Math.round(Math.cos(t * 73) * shake))
    // Its own light falls on the ground and the air
    const power = after < 0 ? light * (0.72 - hold * 0.4) : Math.max(0, 1 - after / 0.7)
    drawHalo(ctx, x, middle, after < 0 ? 84 : 128, look.halo, power)
    drawHalo(ctx, x, y + 2, 78, look.halo, power * 0.8, 0.3)
    if (wet) this.drawMirrored(ctx, x, t, 0.4)
    if (this.water) this.drawGrand(air)
    this.finale?.behind?.(air)
    look.behind(air)
    shockwave(air, look.waves.inks, look.waves.reach, 'back')
    this.drawBody(ctx, moment)
    shockwave(air, look.waves.inks, look.waves.reach, 'front')
    look.before(air)
    this.finale?.before?.(air)
  }

  // Face to face, for calm eyes
  drawCalmPrologue(ctx: Ctx) {
    this.drawMeeting(ctx, FACE_TO_FACE)
  }

  // One picture turns into the other, nothing moves
  drawCalm(ctx: Ctx, { form, veil }: Moment) {
    const { width, height, x, y } = this.frame
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    for (const [role, alpha] of [[this.old, 1], [this.young, form]] as const) {
      if (alpha <= 0) continue
      ctx.globalAlpha = alpha
      ctx.drawImage(role.place, 0, 0)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = css(this.look.dusk, veil)
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(this.dusk, 0, 0)
    drawHalo(ctx, x, y - 34, 96, this.look.halo, 0.4)
    ctx.globalAlpha = 1 - form
    if (form < 1) this.old.kin.draw(ctx, x, y, AT_REST)
    ctx.globalAlpha = form
    if (form > 0) {
      if (this.finale) this.finale.behind?.(this.airOf(ctx, this.stillOf(this.finale)))
      ctx.globalAlpha = form
      this.young.kin.draw(ctx, x, y, AT_REST)
      if (this.finale) this.finale.before?.(this.airOf(ctx, this.stillOf(this.finale)))
    }
    ctx.globalAlpha = 1
  }
}
