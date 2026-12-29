import { beforeEach, describe, expect, it } from 'vitest'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { player, species } from '../../../test/fixtures'
import { makeGlade, makePlaces } from '../../../test/guests'
import { costOf, hindrance, hopesAt, loadDraft, repaired, saveDraft, type Draft } from './plan'

const { balances } = player
const state = makeGlade(null, { places: makePlaces({ orrery: { open: false, opensWith: 'Finish Kiln Atoll' } }) })
const draft: Draft = { plan: { place: 'glade', tier: null, species: null, bait: ['reed', 'shell'], offers: 2 }, limits: { searches: 10, bait: 20 } }
const planned = (plan: Partial<Draft['plan']>, limits: Partial<Draft['limits']> = {}): Draft => ({ plan: { ...draft.plan, ...plan }, limits: { ...draft.limits, ...limits } })

beforeEach(() => localStorage.clear())

describe('what a run can cost', () => {
  it('is never more than the player carries', () => expect(costOf(draft, balances)).toEqual({ searches: 4, bait: 8 }))
  it('is never more than the limits', () => expect(costOf(planned({}, { searches: 2, bait: 3 }), balances)).toEqual({ searches: 2, bait: 3 }))
  it('counts only the bait that was chosen', () => expect(costOf(planned({ bait: ['pearl'], offers: 5 }), balances)).toEqual({ searches: 4, bait: 1 }))
  it('is no bait at all without offers', () => expect(costOf(planned({ offers: 0 }), balances)).toEqual({ searches: 4, bait: 0 }))
})

it.each([
  ['no searches', draft, { ...balances, draw: 0 }, 'no searches'],
  ['no bait chosen', planned({ bait: [] }), balances, 'at least one bait'],
  ['no bait allowed', planned({}, { bait: 0 }), balances, 'Allow some bait'],
  ['none of it in the purse', planned({ bait: ['moon'] }), balances, 'none of that bait'],
])('does not begin with %s', (_name, wanted, purse, words) => expect(hindrance(wanted, purse)).toContain(words))
it('begins without bait when nobody is offered any', () => expect(hindrance(planned({ bait: [], offers: 0 }), balances)).toBeNull())

describe('the plan of last time', () => {
  it('is there again', () => {
    saveDraft(planned({ place: 'stair', tier: 5, bait: ['shell'] }, { searches: 33 }))
    expect(loadDraft(state)).toEqual(planned({ place: 'stair', tier: 5, bait: ['shell'] }, { searches: 33 }))
  })
  it('stays here when its hollow is closed', () => expect(repaired(planned({ place: 'orrery' }), state).plan.place).toBe('glade'))
  it('is mended when it makes no sense', () => {
    const broken = { plan: { ...draft.plan, tier: 1, offers: 99, bait: ['reed', 'reed', 'gold'] }, limits: { searches: -5, bait: Infinity } }
    expect(repaired(broken as unknown as Draft, state)).toEqual(planned({ tier: null, offers: 5, bait: ['reed'] }, { searches: 1, bait: 20 }))
  })
  it('is forgotten when it cannot be read', () => {
    localStorage.setItem('mate.plan', '{oops')
    expect(loadDraft(state).limits).toEqual({ searches: 10, bait: 20 })
  })
})

it('hopes only for those who were met and are born there, the rarest first', () => {
  const entry = (name: string, tier: 1 | 7, patch: Partial<AlmanacEntry>) => ({ species: { ...species, name, tier }, places: ['glade'], ...patch }) as AlmanacEntry
  const entries = [entry('Plain', 1, {}), entry('Great', 7, {}), entry('Elsewhere', 7, { places: ['stair'] }), entry('Stranger', 7, { species: null, places: [] })]
  expect(hopesAt(entries, 'glade').map(({ name }) => name)).toEqual(['Great', 'Plain'])
})
