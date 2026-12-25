import { Heavens } from '../../auth/scene/Heavens'
import { HeldWave } from '../../auth/scene/HeldWave'
import { Water } from '../../auth/scene/Water'
import { loadArt, type Art } from '../../../stage/art'
import { seeded, type Ctx } from '../../../stage/canvas'
import type { Play } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { Bell } from './Bell'
import { Challengers, type Mood } from './Challengers'
import { Crowd } from './Crowd'
import { Fighter } from './Fighter'
import { Lights } from './Lights'
import { placesFor, type Corner, type Places } from './places'

// Everything drawn, back to front
export class Ring implements Play {
  private readonly random = seeded(11)
  private readonly heavens: Heavens
  private readonly wave: HeldWave
  private readonly water: Water
  private readonly bell: Bell
  private readonly crowd: Crowd
  private readonly lights: Lights
  private readonly rivals = new Challengers()
  private team: Fighter[] = []
  private view!: View
  private places!: Places
  private time = 30

  static open = async () => new Ring(...await Promise.all([loadArt('title'), loadArt('../ring')]))

  constructor(private readonly sea: Art, private readonly art: Art) {
    this.heavens = new Heavens(sea, this.random, [
      { name: 'cloud-a', x: -180, up: 30, speed: 0.8 }, { name: 'cloud-b', x: 170, up: 48, speed: 0.6 }, { name: 'cloud-d', x: 20, up: 66, speed: 0.5 },
    ], 1)
    this.wave = new HeldWave(sea, '#ffffff', '#fff6e4')
    this.water = new Water(sea, this.random, '#ffd8a8')
    this.bell = new Bell(art)
    this.crowd = new Crowd(art, this.random)
    this.lights = new Lights(art)
  }

  get busy() {
    return this.bell.busy || this.rivals.busy || this.team.some(({ jumping }) => jumping)
  }

  look(view: View) {
    this.view = view
    this.places = placesFor(view)
    const { horizon, wave } = this.places
    this.heavens.look(view, horizon)
    this.water.look(view, horizon, Math.round(view.width * 0.7))
    this.water.reflect(420, wave - 180, (ctx) => this.wave.draw(ctx, wave, 50, 0))
    this.crowd.look(view.width)
  }

  field(sprites: readonly string[]) {
    if (sprites.join() === this.team.map(({ sprite }) => sprite).join()) return
    this.team = sprites.map((sprite, i) => new Fighter(sprite, i))
    this.team.forEach((fighter, i) => fighter.cheer(i * 0.12))
  }

  expect(mood: Mood, sprites: readonly string[] = []) {
    this.bell.calling = mood === 'search'
    this.lights.mood = mood
    this.rivals.expect(mood, sprites)
  }

  ring() {
    this.bell.strike()
    this.crowd.cheer()
    this.team.forEach((fighter, i) => fighter.cheer(0.1 + i * 0.12))
  }

  settle() {
    this.bell.settle()
    this.crowd.settle()
    this.rivals.settle()
    this.team.forEach((fighter) => fighter.settle())
  }

  step(dt: number) {
    this.time += dt
    for (const part of [this.bell, this.crowd, this.lights, this.rivals, ...this.team]) part.step(dt)
  }

  draw(ctx: Ctx) {
    const { sea, art, view, time, places: { horizon, back, edge, bell, team, rival, wave } } = this
    const { width, tall } = view
    art.paintSky(ctx, width, horizon + 1)
    this.heavens.draw(ctx, Math.round(width / 2), horizon, time)
    sea.draw(ctx, 'moon', Math.round(width * (tall ? 0.5 : 0.36)), horizon - (tall ? 62 : 78))
    sea.draw(ctx, 'isle', Math.round(width * (tall ? 0.9 : 0.8)), horizon + 2)
    this.wave.draw(ctx, wave, horizon + 51, time)
    this.water.draw(ctx, view, horizon + 1, time, 0)
    this.crowd.draw(ctx, back + 4)
    art.draw(ctx, tall ? 'deck-deep' : 'deck', Math.round(width / 2), back + 26)
    for (let x = Math.round(width / 2) - 384; x < width; x += 96) art.draw(ctx, 'ropes', x, back + 5)
    this.lights.draw(ctx, width, bell)
    this.bell.draw(ctx, bell.x, bell.y)
    this.drawStand(ctx, rival)
    this.rivals.draw(ctx, rival, width)
    this.drawStand(ctx, team)
    this.team.forEach((fighter, i) => fighter.draw(ctx, team.x + (i - 1) * team.apart, team.y, { flip: true }))
    ctx.fillStyle = '#0d0b22'
    ctx.fillRect(0, edge + 21, width, view.height)
  }

  private drawStand(ctx: Ctx, { x, y, stand, size }: Corner) {
    this.art.draw(ctx, stand + size, x, y)
  }
}
