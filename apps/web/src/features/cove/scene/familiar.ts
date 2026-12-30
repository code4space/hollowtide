import type { CreatureView, NatureId, SpeciesView } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'
import { speak } from '../../../life/calls'
import type { Land } from '../../../life/ground'
import { Living } from '../../../life/living'
import { Follower, type Spot } from '../../../life/pack'
import type { Walker } from '../../../life/walker'
import { whoIs, type Who } from '../../../life/who'
import type { Ctx } from '../../hub/scene/canvas'
import { drawKin } from '../../hub/scene/crewView'
import type { KinSheets } from '../../hub/scene/kinSheets'
import type { Light } from '../../hub/scene/light'
import type { Particles } from '../../hub/scene/particles'
import type { Haunt } from '../coveMap'
import type { Point } from '../land'
import { SETTING } from './setting'

export interface Being { id: string; sprite: string; who: Who }
export const beingOf = (creature: CreatureView): Being => ({ id: creature.id, sprite: creature.species.sprite, who: whoIs(creature) })
// Unmet, so all we know is the kind
export const strangerOf = ({ id, sprite }: SpeciesView, nature: NatureId): Being => ({ id: `stranger:${id}`, sprite, who: { seed: `stranger:${id}`, nature, rank: 0 } })

export interface FamiliarKit { sheets: KinSheets; bits: Particles; light: () => Light; panOf: (x: number) => number }

const DOES: Record<Haunt['does'], readonly ActName[]> = {
  sleep: ['sleep'], sit: ['rest'], look: ['watch', 'look'], nibble: ['inspect', 'nibble'], splash: ['splash'], quirk: ['tilt', 'twirl', 'bounce'], hide: ['peek', 'shrink', 'peek'],
}
export const spotOf = ({ id, x, y, likes, does, side, stays }: Haunt): Spot => ({ id, x, y, likes, side, stays, acts: DOES[does] })

const LANDED = 1.5
const MERRY = new Set<ActName | null>(['adore', 'pleased', 'hello', 'cheer', 'romp'])

// One of yours on the beach, or one who may become yours
export class CoveFamiliar extends Follower {
  constructor(living: Living, being: Being, [x, y]: Point, public who: Who, private readonly kit: FamiliarKit) {
    super(living, being.sprite, being.id, x, y)
  }

  get cheerful() {
    const { nature } = this.living.temper
    return nature === 'playful' || nature === 'affectionate' || MERRY.has(this.living.act)
  }

  be(who: Who) {
    this.who = who
    this.living.be(who)
  }

  // Leaves for good, whatever it was doing
  moveOn(land: Land, [x, y]: Point) {
    if (!this.visit(land, { id: `away ${this.id}`, x, y, acts: ['look'], stays: true })) return
    this.living.perform()
    this.mode = 'run'
  }

  override step(dt: number, others?: readonly Walker[]) {
    const { lift } = this.living.shown
    super.step(dt, others)
    if (this.living.act === 'splash' && lift > LANDED && this.living.shown.lift <= LANDED) this.kit.bits.splash(this.x, this.y + 7, 7)
  }

  draw(ctx: Ctx, time: number) {
    drawKin(ctx, { id: this.id, x: this.x, y: this.y, z: this.z, look: this.living.shown }, this.kit.sheets, SETTING, this.kit.light(), 0, 0, time)
  }
}

export function enliven(being: Being, at: Point, kit: FamiliarKit): CoveFamiliar {
  const living = new Living({ form: being.sprite, ...being.who }, {
    scene: { place: 'standing' }, height: kit.sheets.heightOf(being),
    onCall: (call) => speak({ form: being.sprite, call, pan: kit.panOf(one.x), own: one.who.look?.voice ?? false }),
    onSign: (sign, { shown, height, side }) => kit.bits.mark(sign, one.x + shown.dx + side * 8, one.y - one.z - shown.lift - height - 6),
  })
  const one = new CoveFamiliar(living, being, at, being.who, kit)
  return one
}
