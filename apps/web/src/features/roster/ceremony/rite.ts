import type { Element } from '@hollowtide/contracts'
import { css, makeSheet, type Ctx } from '../../diorama/canvas'
import { AT_REST, type Shown } from '../../../life/body'
import { F } from '../../../life/frames'
import { loadKin, type Kin } from '../../diorama/kin'
import { drawHalo } from '../../diorama/light'
import { paintDusk, paintPlace } from './backdrop'
import type { RiteFrame } from './frame'
import { LOOKS, type ElementLook } from '../../../stage/looks'
import { LightBody, loadForm, type Form } from './silhouette'
import { shockwave, type Air } from '../../../stage/strokes'
import { BEATS, momentAt, type Moment } from './timeline'

export interface Actor { sprite: string; element: Element }
interface Role { kin: Kin; form: Form; place: HTMLCanvasElement }

const between = (from: number, to: number, share: number) => from + (to - from) * share
const PROUD = { from: 1, to: 1.75 }

async function cast({ sprite, element }: Actor, frame: RiteFrame, look: ElementLook): Promise<Role> {
  const [kin, form, place] = await Promise.all([loadKin(sprite, element), loadForm(sprite), paintPlace(element, frame, look.dusk)])
  return { kin, form, place }
}

// Same moment, same picture
export class Rite {
  private readonly light: LightBody
  private readonly dusk: HTMLCanvasElement

  private constructor(readonly frame: RiteFrame, readonly look: ElementLook, private readonly old: Role, private readonly young: Role) {
    this.light = new LightBody(old.form, young.form, look.glow)
    this.dusk = paintDusk(frame, look.dusk)
  }

  static async open(from: Actor, to: Actor, frame: RiteFrame) {
    const look = LOOKS[to.element]
    const [old, young] = await Promise.all([cast(from, frame, look), cast(to, frame, look)])
    const rite = new Rite(frame, look, old, young)
    // Every halo and stamp is made before the first breath
    const { ctx } = makeSheet(frame.width, frame.height)
    for (const t of [0.6, BEATS.swap, BEATS.hold, BEATS.land + 0.05, BEATS.land + 0.5]) rite.draw(ctx, momentAt(t))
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

  draw(ctx: Ctx, moment: Moment) {
    const { width, height, x, y } = this.frame
    const { after, veil, shake, light, hold, t } = moment
    const { look } = this
    const air = this.airOf(ctx, moment)
    const middle = y - air.tall * 0.5 - moment.lift
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage((after >= 0 ? this.young : this.old).place, 0, 0)
    ctx.fillStyle = css(look.dusk, veil)
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = Math.min(1, 0.35 + veil * 0.8)
    ctx.drawImage(this.dusk, 0, 0)
    ctx.globalAlpha = 1
    ctx.translate(Math.round(Math.sin(t * 61) * shake * 0.6), Math.round(Math.cos(t * 73) * shake))
    // Its own light falls on the ground and the air
    const power = after < 0 ? light * (0.72 - hold * 0.4) : Math.max(0, 1 - after / 0.7)
    drawHalo(ctx, x, middle, after < 0 ? 84 : 128, look.halo, power)
    drawHalo(ctx, x, y + 2, 78, look.halo, power * 0.8, 0.3)
    look.behind(air)
    shockwave(air, look.waves.inks, look.waves.reach, 'back')
    this.drawBody(ctx, moment)
    shockwave(air, look.waves.inks, look.waves.reach, 'front')
    look.before(air)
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
    if (form > 0) this.young.kin.draw(ctx, x, y, AT_REST)
    ctx.globalAlpha = 1
  }
}
