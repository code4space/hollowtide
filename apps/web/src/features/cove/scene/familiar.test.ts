import { describe, expect, it } from 'vitest'
import type { NatureId } from '@hollowtide/contracts'
import { Living } from '../../../life/living'
import { Pack } from '../../../life/pack'
import { HAUNTS } from '../coveMap'
import { groundOf, isFree, nearestFree } from '../ground'
import { Paths } from '../paths'
import { CoveFamiliar, spotOf, type FamiliarKit } from './familiar'

const ground = groundOf(['shore', 'grove', 'cave', 'jetty'])
const paths = new Paths(ground)
const land = { solids: ground.solids, isFree: (x: number, y: number) => isFree(ground, x, y), near: (x: number, y: number) => nearestFree(ground, x, y), route: paths.route.bind(paths) }
const spots = HAUNTS.map(spotOf)
const kit = {} as FamiliarKit
const live = (nature: NatureId, at: readonly [number, number]) => {
  const who = { seed: 'one', nature }
  return new CoveFamiliar(new Living({ form: 'brinepup', ...who }, { scene: { place: 'standing' } }), { id: 'one', sprite: 'brinepup', who }, at, who, kit)
}

function stroll(one: CoveFamiliar, leader: { x: number; y: number }, seconds: number, watch: () => void = () => {}) {
  const pack = new Pack<CoveFamiliar>()
  pack.add(one)
  for (let i = 0; i < seconds * 30; i++) {
    pack.step(1 / 30, { land, spots }, { ...leader, side: 1, moving: false })
    watch()
  }
}

describe('a Familiar on the beach', () => {
  it('only goes where its nature would go, and never into the sea', () => {
    const seen = new Set<string>()
    const one = live('curious', [1010, 400])
    stroll(one, { x: 1130, y: 410 }, 240, () => {
      if (one.errand.kind === 'spot') seen.add(one.errand.spot.id)
      expect(isFree(ground, one.x, one.y)).toBe(true)
    })
    expect(seen.size).toBeGreaterThan(0)
    for (const id of seen) expect(HAUNTS.find((haunt) => haunt.id === id)!.likes).toContain('curious')
  })

  it('comes along when you walk far away', () => {
    const one = live('sleepy', [900, 400])
    stroll(one, { x: 1500, y: 400 }, 20)
    expect(Math.abs(one.x - 1500)).toBeLessThan(180)
  })

  it('stays while you care for it', () => {
    const one = live('playful', [900, 400])
    one.held = true
    stroll(one, { x: 1500, y: 400 }, 8)
    expect(one.x).toBe(900)
  })
})
