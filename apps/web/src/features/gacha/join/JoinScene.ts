import type { ActName } from '../../../life/acts'
import { speak } from '../../../life/calls'
import type { Art } from '../../../stage/art'
import { during, glide, makeSheet, type Ctx, type Random, type Sheet } from '../../../stage/canvas'
import { Motes } from '../../../stage/motes'
import { Performer } from '../../../stage/performer'
import type { Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import type { Guest } from '../scene/Company'
import { boothOf, shotOf, type Booth } from './booth'
import { elementPicture } from './ElementPicture'
import { eyesPicture } from './EyesPicture'
import { toldOf, type JoinScript } from './joinScript'
import { moonPicture } from './MoonPicture'
import type { Instant, Picture } from './picture'
import { starPicture } from './StarPicture'

const PICTURES = { element: elementPicture, stars: starPicture, moon: moonPicture, eyes: eyesPicture } as const
// Glad first, then the one move nobody else has
const GLAD: readonly ActName[] = ['cheer', 'own', 'adore']
// The picture makes room for the plate
const [ASIDE_FROM, ASIDE_TO] = [-0.25, 0.3]

// Everybody who joins gets the whole page for a moment
export class JoinScene {
  private readonly performer: Performer
  private readonly motes: Motes
  private picture: Picture | null = null
  private booth!: Booth
  private view!: View
  private glass!: Sheet
  private t = 0
  private before = -1
  private time = 0

  constructor(private readonly guest: Guest, private readonly script: JoinScript, private readonly glade: Art, random: Random) {
    this.motes = new Motes(random)
    this.performer = new Performer({ form: guest.sprite, seed: guest.id, nature: guest.nature }, { scene: { place: 'player' } })
    this.performer.living.face(1)
  }

  look(view: View) {
    this.view = view
    this.booth = boothOf(view)
    this.glass = makeSheet(view.width, view.height)
    this.picture = null
  }

  private instant(ctx: Ctx): Instant | null {
    const { performer, view, booth, t, time, script, guest, motes, glade, glass } = this
    if (!performer.art) return null
    return { ctx, view, booth, x: booth.x, y: booth.y, t, time, told: toldOf(script, t), after: t - script.reveal, script, guest, body: performer.art, performer, motes, glade, glass }
  }
  private get shown(): Picture | null {
    const { guest, view, booth, script: { idea } } = this
    if (idea === 'hop') return null
    return this.picture ??= PICTURES[idea]({ guest, view, booth })
  }

  step(dt: number, t: number) {
    this.time += dt
    this.before = this.t
    this.t = t
    const { script: { reveal }, performer } = this
    const passed = (moment: number) => this.before < reveal + moment && t >= reveal + moment
    if (passed(0)) {
      performer.living.perform(...GLAD)
      speak({ form: this.guest.sprite, call: 'happy', pan: 0, own: false })
    }
    if (t >= reveal) performer.step(dt)
    this.motes.step(dt)
    const at = this.instant(this.glass.ctx)
    if (at) this.shown?.happen?.(at, passed, dt)
  }
  settle(t: number) {
    this.before = this.t = t
    this.motes.clear()
    this.performer.settle()
  }

  get camera(): Shot {
    const { t, booth, script: { plate, reveal } } = this
    const beside = glide(during(t, plate + ASIDE_FROM, plate + ASIDE_TO))
    const since = t - reveal
    return { ...shotOf(booth, beside, since > 0 && since < 0.3 ? 0.07 * (1 - since / 0.3) : 0) }
  }

  draw(ctx: Ctx) {
    const at = this.instant(ctx)
    if (!at) return
    this.shown?.draw(at)
    this.motes.draw(ctx)
  }
}
