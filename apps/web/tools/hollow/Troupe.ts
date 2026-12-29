import type { Charm, Element, EncounterView, GachaState, NatureId, PlaceId, ShadowView, Tier, Touch } from '@hollowtide/contracts'
import { speciesNamed, speciesView } from '../../../api/src/content/species.ts'
import { Playing } from '../../src/features/gacha/approach/Playing'
import { BREATH } from '../../src/features/gacha/approach/Round'
import type { HollowScene } from '../../src/features/gacha/scene/hollow'
import { Vista } from '../../src/features/gacha/scene/Vista'
import { Director, type Sounds } from '../../src/features/gacha/show/Director'
import { prefersReducedMotion } from '../../src/lib/motion'
import { loadCreature } from '../../src/stage/creature'
import { makeAnswer, makeGuest, makeRing } from '../../src/test/guests'

export interface Who { name: string; nature?: NatureId; known?: boolean; trail?: boolean; grown?: number; second?: Element }

const silent = { stop: () => undefined }
const MUTE: Sounds = { play: () => silent, jingle: () => silent, hush: () => undefined }
const nobody = {} as GachaState
// How late a touch comes for each verdict
const LATENESS: Partial<Record<Touch, number>> = { perfect: 0, good: 130, startled: 0 }
const { max } = Math

// Plays every part of a visit, without a server
export class Troupe {
  // Whoever leaves is gone as soon as that has been told
  readonly director = new Director(MUTE, prefersReducedMotion, (act) => {
    if (act.kind === 'answer' && act.result.escaped) this.scene!.host(null)
  })

  constructor(private readonly place: PlaceId) {}
  scene: HollowScene | null = null

  enter(scene: HollowScene) {
    this.scene = scene
  }

  guest({ name, nature = 'curious', known, trail = false, grown }: Who): EncounterView {
    const species = speciesView(speciesNamed(name))
    return makeGuest(species.tier, { id: `guest-${name}`, species, nature, trail, meeting: known ? 'crew' : 'new', place: this.place, grown: grown ? { level: grown } : null })
  }
  // Every picture is there before the play begins
  async ready(names: readonly string[]) {
    await Promise.all([Vista.open(), ...names.map((name) => loadCreature(speciesView(speciesNamed(name)).sprite))])
  }

  host(who: Who | null) { this.scene!.host(who && this.guest(who)) }
  call(lure: Charm | null) { this.director.call(lure, this.place) }
  reveal(who: Who, lowest?: Tier) {
    const guest = this.guest(who)
    this.director.reveal(guest, lowest)
    this.scene!.host(guest)
  }
  // Two of the same tier wait, and nobody stands there
  shadows(names: readonly [string, string] | null, tier: Tier = 3) {
    this.scene!.shadows?.(names && names.map((name, i): ShadowView => {
      const { sprite, elements } = speciesView(speciesNamed(name))
      return { index: i ? 1 : 0, sprite, elements, meeting: 'new', hint: '' }
    }), tier)
  }
  finding(there: boolean) { this.scene!.finding?.(there) }
  spots() { return { shadows: this.scene!.shadowSpots?.() ?? [], finding: this.scene!.findingSpot?.() ?? null } }
  point(at: readonly [number, number] | null) { this.scene!.point(at) }
  bait(who: Who, charm: Charm) { this.director.bait(this.guest(who), charm) }

  // One ring for each verdict, touched as somebody would who gets it
  approach(who: Who, charm: Charm, touches: readonly Touch[], apart = 900) {
    const guest = this.guest(who)
    const rings = touches.map((verdict, i) => makeRing(900 + i * apart, { decoy: verdict === 'startled' }))
    const approach = { charm, rings, length: 900 + touches.length * apart, breath: null }
    const playing = new Playing({ rings, elements: guest.species.elements, charm, calm: prefersReducedMotion })
    playing.answer({ onStep: (_, told) => this.director.heed(told), onDone: () => undefined })
    this.director.approach({ ...guest, approach }, charm)
    this.scene!.attend(playing)
    playing.start()
    this.touchAll(playing, touches, rings.map(({ meets }) => meets))
  }
  private touchAll(playing: Playing, touches: readonly Touch[], meets: readonly number[]) {
    const from = performance.now() + BREATH
    let next = 0
    const watch = () => {
      const late = LATENESS[touches[next]!]
      if (late === undefined) next++
      else if (performance.now() >= from + meets[next]! + late) {
        playing.touch(performance.now())
        next++
      }
      if (next < touches.length) requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
  }

  decide(who: Who, charm: Charm, chance = 50) { this.director.decide(this.guest(who), charm, { chance }) }
  answer(who: Who, charm: Charm, result: 'joins' | 'refuses' | 'leaves') {
    const guest = this.guest(who)
    this.director.answer(guest, charm, makeAnswer(result === 'joins', nobody, { escaped: result === 'leaves' }))
  }

  // Milliseconds of a frame, on the clock of the wall. Whole: until everything is painted, not only asked for
  cost(frames: number, whole: boolean) {
    const canvas = document.querySelector('canvas')!
    const ctx = canvas.getContext('2d')!
    const times = Array.from({ length: frames }, () => {
      const from = window.realNow()
      window.advance(1 / 60)
      if (whole) ctx.getImageData(0, 0, 1, 1)
      return window.realNow() - from
    }).sort((a, b) => a - b)
    return { middle: times[frames >> 1]!, slow: times[max(0, Math.floor(frames * 0.95) - 1)]! }
  }
}

