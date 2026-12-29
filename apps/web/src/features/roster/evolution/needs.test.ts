import { describe, expect, it } from 'vitest'
import type { EvolutionNeedView, EvolutionPathView } from '@hollowtide/contracts'
import { player, species } from '../../../test/fixtures'
import { knotOf, ownedOf, stateOf, stirringOf } from './needs'

const need = (patch: Partial<EvolutionNeedView> = {}): EvolutionNeedView => ({ kind: 'level', text: 'Reach level 16', known: true, met: false, progress: 12, target: 16, cost: null, ...patch })
const gift = { name: 'a', description: '' }
const changes = { stats: { hp: 1, atk: 1, def: 1, spd: 1 }, role: 'Combat' as const, knack: gift, element: gift, signature: gift, ultimate: gift, trait: gift, passive: gift }
const path = (patch: Partial<EvolutionPathView> = {}): EvolutionPathView => ({ speciesId: 5, species: null, whisper: '', needs: [need()], ready: false, changes: null, trial: null, ...patch })
const met = need({ met: true, progress: 16 })
const hidden = need({ known: false, progress: 0, target: 0 })

describe('the knots of a path', () => {
  it('sketches what is only a hint, even when it is met', () => {
    expect(knotOf(hidden)).toBe('sketch')
    expect(knotOf({ ...hidden, met: true })).toBe('sketch')
  })

  it('ties a knot once the need is met', () => {
    expect(knotOf(need())).toBe('loose')
    expect(knotOf(met)).toBe('tied')
  })

  it('counts what the player owns, not only what is needed', () => {
    const dust = need({ kind: 'dust', cost: 'dust', progress: 100, target: 100, met: true })
    expect(ownedOf(dust, player.balances)).toBe(300)
    expect(ownedOf(dust, undefined)).toBe(100)
    expect(ownedOf(need(), player.balances)).toBe(12)
  })
})

describe('the state of a path', () => {
  it('stays unknown until the form has been met', () => {
    expect(stateOf(path())).toBe('unknown')
    expect(stateOf(path({ species }))).toBe('known')
    expect(stateOf(path({ species, ready: true, changes }))).toBe('ready')
  })
})

describe('the mark on a driftkin', () => {
  it('is ready when any path is', () => {
    expect(stirringOf({ evolutions: [path(), path({ species, ready: true, changes })] })).toBe('ready')
  })

  it('stirs when one known knot is left', () => {
    expect(stirringOf({ evolutions: [path({ needs: [met, need()] })] })).toBe('stirring')
  })

  it('says nothing while a need is still a riddle or two are open', () => {
    expect(stirringOf({ evolutions: [path({ needs: [met, hidden] })] })).toBeNull()
    expect(stirringOf({ evolutions: [path({ needs: [need(), need()] })] })).toBeNull()
    expect(stirringOf({ evolutions: [] })).toBeNull()
  })
})
