import { audio } from '../../../audio/AudioManager'
import { loadArt, type Art } from '../../../stage/art'
import { seeded, type Ctx, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import type { Play } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import type { Cue } from './cues'
import { drawFar } from './drawFar'
import { Fireflies } from './Fireflies'
import { Grass } from './Grass'
import { Guest, type Beat } from './Guest'
import { Hangings } from './Hangings'
import { layoutFor, type Layout } from './layout'
import { Offer } from './Offer'
import { Shafts } from './Shafts'
import { Spiral } from './Spiral'
import { Stir } from './Stir'
import { dimmed, lifted, tierLight } from './tierLight'
import { Watchers } from './Watchers'

const SEARCH_LOOP = 0.9
const RUSTLE = 150

export class Glade implements Play {
  private readonly random = seeded(Date.now())
  private readonly grass: Grass
  private readonly hangings: Hangings
  private readonly spiral: Spiral
  private readonly shafts = new Shafts()
  private readonly flies = new Fireflies(this.random)
  private readonly watchers = new Watchers(this.random)
  private readonly stir = new Stir(this.random)
  private readonly offer = new Offer()
  private readonly guest: Guest
  private view!: View
  private layout!: Layout
  private time = 20
  private cue: Cue = { kind: 'empty' }
  private age = 0
  private side = 1
  private gaze = 0
  private pointer: Spot | null = null

  static open = async () => new Glade(await loadArt('glade'))

  constructor(private readonly art: Art) {
    this.grass = new Grass(art)
    this.hangings = new Hangings(art)
    this.spiral = new Spiral(art)
    this.guest = new Guest((beat) => this.onBeat(beat))
  }

  get busy() {
    return ['searching', 'stirring', 'offered', 'bond'].includes(this.cue.kind) || this.guest.moving || this.offer.busy
  }

  private get spot(): Spot {
    return [Math.round(this.view.width / 2), Math.round(this.view.height * (1 - this.layout.floor))]
  }

  look(view: View) {
    this.view = view
    this.layout = layoutFor(view)
    const { back, hollow, roots, front, hangings, eyes, pool } = this.layout
    this.grass.look([back, hollow, roots, front])
    this.hangings.look(hangings)
    this.watchers.look(eyes)
    this.flies.look(view)
    this.offer.look([-Math.min(70, view.width * 0.3), view.height * this.layout.floor], pool)
  }

  // Screen pixels, null when the pointer has left
  point(at: Spot | null) {
    if (!at || !this.view) {
      this.pointer = null
      this.watchers.notice(null)
      return
    }
    const [sx, sy] = this.spot
    const [x, y] = [at[0] / this.view.scale - sx, at[1] / this.view.scale - sy]
    if (this.pointer) this.hangings.touch(x, y, x - this.pointer[0])
    if (this.pointer && Math.abs(x - this.pointer[0]) > 1.5) this.grass.part(x, y + 12, Math.min(26, Math.abs(x - this.pointer[0]) * 4))
    this.pointer = [x, y]
    this.watchers.notice(this.pointer)
  }

  show(cue: Cue) {
    const before = this.cue
    this.cue = cue
    this.age = 0
    if (cue.kind === 'searching') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.guest.leave()
      this.spiral.light(null)
      this.offer.clear()
      this.watchers.hide(1.6)
    }
    if (cue.kind === 'empty') this.spiral.light(null)
    if (cue.kind === 'empty' && before.kind !== 'friends') this.guest.leave()
    if (cue.kind === 'stirring') this.guest.arrive(cue.guest, cue.lasts / 1000)
    if (cue.kind === 'here') {
      this.guest.stay(cue.guest)
      this.spiral.light(tierLight(cue.guest.tier))
    }
    if (cue.kind === 'offered') this.offer.fly(cue.charm, cue.lasts / 1000)
    if (cue.kind === 'bond') {
      this.offer.bond(cue.charm, cue.beat, cue.lasts / 1000)
      this.guest.wonder()
    }
    if (cue.kind === 'friends') this.befriend(cue)
    if (cue.kind === 'refused') {
      this.offer.refuse(cue.manner)
      this.guest.refuse()
    }
  }

  private befriend({ guest, charm }: Extract<Cue, { kind: 'friends' }>) {
    this.guest.stay(guest)
    this.guest.joy()
    this.offer.give()
    this.hangings.push(2.4)
    this.watchers.peek()
    this.stir.celebrate(tierLight(guest.tier), charm)
  }

  private onBeat(beat: Beat) {
    if (beat === 'eyes') return audio.play('step', { pitch: 0.7 })
    const { cue } = this
    this.grass.part(0, 0, 210)
    this.stir.land()
    if ('guest' in cue) this.spiral.light(tierLight(cue.guest.tier))
    this.hangings.push(0.9)
    audio.play('step', { pitch: 1.1 })
  }

  // Something moves through the reeds towards the hollow
  private rustle(dt: number) {
    const { cue, age } = this
    const loop = cue.kind === 'searching' ? Math.min(0.85, age / SEARCH_LOOP) : cue.kind === 'stirring' ? 0.3 + (age / (cue.lasts / 1000)) * 1.75 : 2
    if (loop > 1.05) return
    const x = this.side * RUSTLE * (1 - Math.min(1, loop)) + Math.sin(this.time * 19) * 4
    this.grass.part(x, x > -50 && x < 50 ? -8 : -26, 900 * dt)
    if (this.random() < dt * 22) this.stir.rustle(x)
  }

  private endOffer(ended: ReturnType<Offer['step']>) {
    if (ended === 'kick') {
      this.stir.splash(this.layout.pool)
      audio.play('wave', { pitch: 1.6 })
    }
    if (ended === 'sneeze') this.stir.sneeze()
    if (ended === 'bite' && 'charm' in this.cue) this.stir.crumbs(this.cue.charm)
  }

  step(dt: number) {
    this.time += dt
    this.age += dt
    this.gaze += (((this.pointer?.[0] ?? 0) / this.view.width) * 2 - this.gaze) * Math.min(1, dt * 2)
    this.rustle(dt)
    this.stir.breeze(dt, this.view.width / 2, -this.spot[1] * 0.75, this.layout.pool)
    this.grass.step(dt)
    this.hangings.step(dt, this.time)
    this.spiral.step(dt)
    this.guest.step(dt)
    this.stir.step(dt)
    this.watchers.step(dt)
    this.flies.step(dt, this.cue.kind === 'friends', this.cue.kind === 'searching' || this.cue.kind === 'stirring')
    this.endOffer(this.offer.step(dt))
  }

  settle() {
    this.guest.settle()
    this.spiral.settle()
    this.stir.clear()
    if (this.cue.kind !== 'bond' && this.cue.kind !== 'offered') this.offer.clear()
  }

  // The hollow glows in the colour of whoever comes
  private drawBacklight(ctx: Ctx, x: number, y: number) {
    const { backlight, look } = this.guest
    if (!look || !backlight) return
    const tint = lifted(tierLight(look.tier), 0.25)
    drawGlow(ctx, x, y - 42, 66, dimmed(tint, 0.8), backlight)
    drawGlow(ctx, x, y - 34, 40, dimmed(tint, 0.5), backlight)
  }

  draw(ctx: Ctx) {
    const { art, layout, time, view } = this
    const [cx, floor] = this.spot
    const y = floor + this.stir.jolt
    // Near things move more than far ones
    const slide = (depth: number) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
    drawFar(ctx, art, layout, { width: view.width, far: slide(1), mid: slide(2), floor: y, time })
    art.draw(ctx, 'ground', x, y)
    if (layout.marker) art.draw(ctx, 'marker', x + layout.marker[0], y + layout.marker[1])
    this.grass.draw(ctx, layout.back, x, y, time)
    art.draw(ctx, 'tree-back', x, y - 6)
    this.drawBacklight(ctx, x, y)
    this.grass.draw(ctx, layout.hollow, x, y, time)
    if (this.guest.inside) this.guest.draw(ctx, x, y + 8)
    art.draw(ctx, 'tree', x, y - 6)
    this.watchers.draw(ctx, x, y)
    art.draw(ctx, 'crown', x, y - 6)
    this.spiral.draw(ctx, x, y - 6, time)
    this.hangings.draw(ctx, x, y - 6)
    if (!view.tall) {
      art.draw(ctx, 'woods-front', slide(4) - Math.max(212, view.width / 2 + 10), y - 58)
      art.draw(ctx, 'woods-front', slide(4) + Math.max(216, view.width / 2 + 12), y - 58, { flip: true })
    }
    for (const thing of layout.things) art.draw(ctx, thing.name, x + thing.x, y + thing.y, thing)
    this.grass.draw(ctx, layout.roots, x, y, time)
    this.shafts.draw(ctx, x, y + 26, time, 1)
    this.stir.drawRings(ctx, x, y + 8)
    this.offer.drawLight(ctx, x, y + 8, time)
    if (!this.guest.inside) {
      this.guest.drawShadow(ctx, x, y + 8)
      this.guest.draw(ctx, x, y + 8)
    }
    this.offer.draw(ctx, x, y + 8)
    this.grass.draw(ctx, layout.front, x, y, time)
    this.stir.drawMotes(ctx, x, y + 8)
    this.flies.draw(ctx, x, y, time)
    for (const { name, in: inset, down, right } of layout.near) {
      const at = right ? view.width - inset : inset
      art.bend(ctx, name, at - Math.round(this.gaze * 6), view.height + down, Math.sin(time * 0.8 + inset) * 2.6, { flip: right })
    }
  }
}
