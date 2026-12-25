import { doing, type Crew } from '../crew/kin'
import { attend, calm, gather, live, notice, pet, type Member } from '../crew/live'
import type { Place } from '../crew/places'
import type { Ground } from '../../../life/ground'
import type { Cover } from '../viewport'
import { frame, type Camera } from './camera'
import type { Ctx } from './canvas'
import type { SceneData } from './data'
import { FLOOR, type Landmark } from './layouts'
import { Motion } from './motion'
import { Painting } from './painting'
import { seeded, seedOf } from '../../../life/random'
import { groundOf, isCovered, placesInView } from './seats'

// Inset is what the board covers below, covers hide faces
export interface View { width: number; height: number; inset: number; covers: readonly Cover[]; hour: number; tide: boolean }
export interface KinNews { id: string; doing: string }
export interface Spare { id: string; x: number; y: number }

const LONGEST = 0.12
const ROPES = 10

const namesOf = (places: readonly Place[]) => places.map(({ id }) => id).join()

// The crew on the quay, and the picture of it
export class Stage {
  camera!: Camera
  crew: Crew = { kin: [], places: [], hour: 12, time: 0 }
  // Where the interface begins again, on the page
  floorEnd = 0
  private time = 0
  private readonly ctx: Ctx
  private readonly random = seeded(seedOf(new Date().toDateString()) + new Date().getMinutes())
  private readonly painting: Painting
  private readonly motion = new Motion()
  private ground: Ground = { left: 0, right: 1, back: FLOOR.back, front: FLOOR.front, solids: [] }
  private tide = false
  private seats: readonly Place[] = []
  private spare: readonly Place[] = []
  private members: readonly Member[] = []
  private empty = 0
  private held: string | null = null
  private pointed: Landmark | null = null
  private frozen = false
  private host = true

  constructor(private readonly canvas: HTMLCanvasElement, data: SceneData) {
    this.ctx = canvas.getContext('2d')!
    this.painting = new Painting(data, this.random)
  }

  look({ width, height, inset, covers, hour, tide }: View) {
    const old = this.camera as Camera | undefined
    const camera = frame(width, height, inset)
    const seats = placesInView(camera, covers)
    const moved = !old || namesOf(seats) !== namesOf(this.seats) || camera.layout !== old.layout || camera.width !== old.width
    Object.assign(this, { camera, seats, tide, floorEnd: height - inset + ROPES })
    const { perrin } = camera.layout
    this.host = !!perrin && !isCovered(camera, { ...perrin, z: 0 }, covers)
    this.fit(camera)
    this.crew = { ...this.crew, hour }
    if (moved) {
      this.ground = groundOf(camera)
      this.painting.frame(camera)
      this.assemble()
    }
    this.painting.relight(camera, hour)
  }

  private fit({ width, height, scale }: Camera) {
    this.canvas.style.width = `${width * scale}px`
    if (this.canvas.width === width && this.canvas.height === height) return
    this.canvas.width = width
    this.canvas.height = height
    this.ctx.imageSmoothingEnabled = false
  }

  // Cushions wait where nobody else may settle
  private assemble() {
    const { layout } = this.camera
    this.motion.forget()
    this.spare = layout.spare.slice(0, this.empty).flatMap((id) => layout.places.filter((place) => place.id === id))
    const places = this.seats.filter((place) => !this.spare.some(({ id }) => id === place.id))
    this.crew = { ...gather(this.members, places, this.crew.hour, this.random), time: this.time }
  }

  async invite(members: readonly Member[], empty = 0) {
    await Promise.all(members.map(({ sprite }) => this.painting.sheets.load(sprite).catch(() => undefined)))
    const same = members.length === this.members.length && members.every(({ id }, i) => this.members[i]!.id === id)
    this.members = members
    this.empty = empty
    if (this.camera && !(same && this.crew.kin.length)) this.assemble()
  }

  pet(id: string) {
    this.crew = pet(this.crew, id, this.random)
  }

  hold(id: string | null) {
    this.held = id
  }

  point(landmark: Landmark | null) {
    this.pointed = landmark
  }

  pointer(x: number, y: number) {
    this.crew = notice(this.crew, ...this.toWorld(x, y))
  }

  news = (): KinNews[] => this.crew.kin.map((kin) => ({ id: kin.id, doing: doing(this.crew, kin) }))
  spares = (): readonly Spare[] => this.spare.map(({ id, x, y }) => ({ id, x, y }))

  // Page position to the world and back
  toWorld = (x: number, y: number) => [x / this.camera.scale + this.camera.left, y / this.camera.scale + this.camera.top] as const
  toPage = (x: number, y: number) => [(x - this.camera.left) * this.camera.scale, (y - this.camera.top) * this.camera.scale] as const

  step(seconds: number) {
    const dt = Math.min(LONGEST, seconds)
    this.frozen = false
    this.time += dt
    this.crew = live(this.held ? attend(this.crew, this.held, this.random) : this.crew, dt, this.ground, this.random)
    this.painting.step(dt, this.camera, this.crew.kin, this.time, this.tide)
  }

  // Nothing moves, petting still gets an answer
  pause(seconds: number) {
    this.frozen = true
    const aged = this.crew.kin.map((kin) => (kin.act === 'petted' ? { ...kin, age: kin.age + seconds } : kin))
    this.crew = calm({ ...this.crew, kin: aged })
    this.painting.bits.clear()
  }

  draw() {
    const { camera, spare, pointed, host, time, tide, painting } = this
    const kin = this.crew.kin.map((one) => (this.frozen ? this.motion.still({ ...one, act: 'sit', age: 0.2 }) : this.motion.show(one, time)))
    painting.draw(this.ctx, { camera, light: painting.light, kin, spare, pointed, host, time, tide })
  }
}
