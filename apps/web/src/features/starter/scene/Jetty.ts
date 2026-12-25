import type { SpeciesView } from '@hollowtide/contracts'
import { Heavens } from '../../auth/scene/Heavens'
import { HeldWave } from '../../auth/scene/HeldWave'
import { Water } from '../../auth/scene/Water'
import { loadArt, type Art } from '../../../stage/art'
import { seeded, type Ctx, type RGB } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { Motes } from '../../../stage/motes'
import type { Play } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { Friend } from './Friend'
import { placesFor, type Places } from './places'

const LAMP: RGB = [150, 100, 40]

// The landing stage at first light, with three who were left behind
export class Jetty implements Play {
  private readonly random = seeded(5)
  private readonly water: Water
  private readonly wave: HeldWave
  private readonly heavens: Heavens
  private readonly motes = new Motes(this.random)
  private friends: Friend[] = []
  private view!: View
  private places!: Places
  private time = 12
  private gaze = 0
  private pointer = 0

  static open = async () => new Jetty(await loadArt('title/dawn'))

  constructor(private readonly art: Art) {
    this.water = new Water(art, this.random, '#fffdf2')
    this.wave = new HeldWave(art, '#ffffff', '#ffffff')
    this.heavens = new Heavens(art, this.random, [
      { name: 'cloud-a', x: -220, up: 34, speed: 1 }, { name: 'cloud-b', x: 160, up: 60, speed: 0.7 }, { name: 'cloud-c', x: -40, up: 78, speed: 0.6 }, { name: 'cloud-d', x: 330, up: 26, speed: 0.6 },
    ], 0)
  }

  get busy() {
    return this.friends.some(({ greeting }) => greeting)
  }

  look(view: View) {
    this.view = view
    this.places = placesFor(view, this.friends.length || 3)
    const { horizon, wave, middle } = this.places
    this.water.look(view, horizon, middle - 40)
    this.heavens.look(view, horizon)
    this.water.reflect(460, middle + wave[0] - 230, (ctx) => this.art.draw(ctx, 'wave', middle + wave[0], wave[1]))
  }

  invite(options: readonly SpeciesView[]) {
    this.friends = options.map((species, i) => new Friend(species, i))
    if (this.view) this.look(this.view)
  }

  choose(index: number) {
    this.friends.forEach((friend, i) => friend.choose(i === index))
  }

  point(share: number) {
    this.pointer = share
  }

  private standOf(index: number) {
    const { middle, floor, friends } = this.places
    const [x, y] = friends[index] ?? [0, 0]
    return [middle + Math.round(x), floor + y] as const
  }

  step(dt: number) {
    this.time += dt
    this.gaze += (this.pointer - this.gaze) * Math.min(1, dt * 1.6)
    this.friends.forEach((friend, i) => friend.step(dt, ...this.standOf(i), this.motes))
    this.motes.step(dt)
  }

  settle() {
    this.friends.forEach((friend) => friend.settle())
    this.motes.clear()
  }

  draw(ctx: Ctx) {
    const { art, view, time, places: { horizon, middle, floor, ferry, wave, friends } } = this
    const slide = (depth: number) => middle - Math.round(this.gaze * depth)
    art.paintSky(ctx, view.width, horizon + 1)
    this.heavens.draw(ctx, slide(1), horizon, time)
    art.draw(ctx, 'isle', slide(1) - (view.tall ? 66 : 62), horizon + 2)
    this.wave.draw(ctx, slide(2) + wave[0], horizon + 1 + wave[1], time)
    this.heavens.drawGulls(ctx, slide(2) - 20, horizon - 70, time)
    this.water.draw(ctx, view, horizon + 1, time, slide(2) - middle)
    if (ferry) this.drawFerry(ctx, middle + ferry[0], floor + ferry[1])
    art.draw(ctx, 'pier', middle, floor - 4)
    this.drawLamp(ctx, !view.tall, view.tall ? middle - 82 : middle + friends.length * 44, floor - 28)
    if (view.width > 560) art.draw(ctx, 'boxes', middle + friends.length * 50 + 70, floor - 20)
    // Those in front are drawn last
    const order = this.friends.map((_, i) => i).sort((a, b) => this.standOf(a)[1] - this.standOf(b)[1])
    for (const i of order) this.friends[i]!.draw(ctx, ...this.standOf(i))
    this.motes.draw(ctx)
  }

  private drawFerry(ctx: Ctx, x: number, y: number) {
    this.art.draw(ctx, 'ferry', x, y + Math.round(Math.sin(this.time * 1.2) * 1.4))
  }

  private drawLamp(ctx: Ctx, flip: boolean, x: number, y: number) {
    const [hx, hy] = this.art.marks('pole', 'hook')[0]!
    this.art.draw(ctx, 'pole', x, y, { flip })
    const at = x + (flip ? -hx : hx) + Math.sin(this.time * 1.3) * 1.4
    this.art.draw(ctx, 'lantern', at, y + hy)
    drawGlow(ctx, at, y + hy + 12, 24, LAMP, 0.6)
  }
}
