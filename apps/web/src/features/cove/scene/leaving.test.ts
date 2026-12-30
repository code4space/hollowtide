import { describe, expect, it } from 'vitest'
import type { NatureId } from '@hollowtide/contracts'
import { Living } from '../../../life/living'
import { Pack } from '../../../life/pack'
import { STRANDED } from '../coveMap'
import { groundOf, isFree, nearestFree } from '../ground'
import { Paths } from '../paths'
import { CoveFamiliar, spotOf, type FamiliarKit } from './familiar'

const ground = groundOf([])
const paths = new Paths(ground)
const land = { solids: ground.solids, isFree: (x: number, y: number) => isFree(ground, x, y), near: (x: number, y: number) => nearestFree(ground, x, y), route: paths.route.bind(paths) }
const NATURES: NatureId[] = ['playful', 'shy', 'sleepy']

describe('a stranger that was not chosen', () => {
  it.each([[1, 3], [1, 5], [1, 7.3], [2, 3], [2, 6]])('gets up from its place and is well on its way soon (%i, after %f s)', (place, wait) => {
    const haunt = STRANDED[place]!
    const who = { seed: 'one', nature: NATURES[place]! }
    const one = new CoveFamiliar(new Living({ form: 'thimbloom', ...who }, { scene: { place: 'standing' } }), { id: 'one', sprite: 'thimbloom', who }, [haunt.x, haunt.y], who, {} as FamiliarKit)
    const pack = new Pack<CoveFamiliar>()
    pack.add(one)
    const pass = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) pack.step(1 / 30, { land, spots: [] }, { x: 1150, y: 410, side: 1, moving: false }) }
    one.visit(land, spotOf(haunt))
    pass(wait)
    one.moveOn(land, [1690, 336 + place * 24])
    pass(6)
    expect(one.x).toBeGreaterThan(haunt.x + 150)
  })
})
