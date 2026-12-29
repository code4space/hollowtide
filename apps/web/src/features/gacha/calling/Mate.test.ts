import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CallBody, CallResult, GachaState } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { createStore } from '../../../app/store'
import { balances, mockApi } from '../../../test/fixtures'
import { makeCall, makeGlade, makeGuest } from '../../../test/guests'
import { Mate } from './Mate'
import type { Draft } from './plan'

const draft = (plan: Partial<Draft['plan']> = {}, limits: Partial<Draft['limits']> = {}): Draft => ({
  plan: { place: 'glade', tier: 6, species: null, bait: ['reed', 'shell'], offers: 2, ...plan }, limits: { searches: 3, bait: 20, ...limits },
})
let current: GachaState
let purse: typeof balances
// What the next requests bring, the last one again and again
let replies: (() => { status?: number; body?: unknown })[]
let bodies: CallBody[]
let gate: Promise<void> | null
let offline: boolean

const empty = () => makeGlade(null, { balances: purse })
const spend = (cost: Partial<typeof balances>) => { purse = { ...purse, ...Object.fromEntries(Object.entries(cost).map(([kind, amount]) => [kind, purse[kind as 'draw'] - amount])) } }
const brings = (outcome: CallResult['outcome'], patch: Partial<CallResult> = {}, here: () => GachaState = empty) => () => {
  spend(patch.spent ?? { draw: 1 })
  current = here()
  return { body: makeCall(outcome, current, patch) }
}

async function ready(...first: typeof replies) {
  replies = first
  mockApi({
    'GET gacha': () => (offline ? { status: 500, body: {} } : { body: current }),
    'POST gacha/call': (body) => { bodies.push(body as CallBody); return (replies.length > 1 ? replies.shift()! : replies[0]!)() },
  })
  const answer = fetch
  vi.stubGlobal('fetch', async (request: Request) => { if (request.url.endsWith('gacha/call')) await gate; return answer(request) })
  const store = createStore()
  await store.dispatch(api.endpoints.getGacha.initiate())
  const visit = { welcome: vi.fn(async () => undefined) }
  const sounds = { play: vi.fn() }
  const mate = new Mate(store, visit, sounds, 0)
  return { mate, visit, sounds, over: () => vi.waitFor(() => expect(mate.getRun()?.state).toBe('over')) }
}

beforeEach(() => {
  localStorage.clear()
  purse = { ...balances, draw: 10 }
  current = makeGlade(null, { balances: purse })
  bodies = []
  gate = null
  offline = false
})

describe('the limits of the player', () => {
  it('end the run after the last search', async () => {
    const { mate, visit, over } = await ready(brings('passedBy'))
    mate.start(draft())
    await over()
    expect(bodies).toHaveLength(3)
    expect(mate.getRun()).toMatchObject({ spent: { draw: 3 }, end: { why: 'searches', waiting: null } })
    expect(visit.welcome).not.toHaveBeenCalled()
  })

  it('never let it spend more bait than allowed', async () => {
    const offered = (count: number) => brings('passedBy', { offers: Array(count).fill({ charm: 'reed', chance: 20, accepted: false }), spent: { draw: 1, reed: count } })
    const { mate, over } = await ready(offered(2), offered(1))
    mate.start(draft({}, { bait: 3, searches: 9 }))
    await over()
    expect(bodies.map(({ plan }) => plan.offers)).toEqual([2, 1])
    expect(mate.getRun()).toMatchObject({ spent: { draw: 2, reed: 3 }, end: { why: 'bait' } })
  })

  it('do not count a guest who was already there', async () => {
    current = makeGlade(makeGuest(2), { balances: purse })
    const { mate, over } = await ready(brings('passedBy', { spent: {} }), brings('passedBy'))
    mate.start(draft({}, { searches: 1 }))
    await over()
    expect(bodies.map(({ currentEncounterId }) => currentEncounterId)).toEqual(['guest-2', null])
    expect(mate.getRun()!.spent.draw).toBe(1)
  })
})

describe('a first landing', () => {
  it('is kept for the player to read afterwards', async () => {
    const landed = (): GachaState => { const state = empty(); return { ...state, places: state.places.map((place) => ({ ...place, arrival: [{ speaker: null, portrait: null, text: 'Somebody left the lamp on.' }] })) } }
    const { mate, over } = await ready(brings('passedBy', {}, landed), brings('passedBy'))
    mate.start(draft())
    await over()
    expect(mate.getRun()!.arrival).toMatchObject({ id: 'glade', arrival: [{ speaker: null, portrait: null, text: 'Somebody left the lamp on.' }] })
  })
})

describe('somebody for the player', () => {
  it.each(['fresh', 'grown', 'species', 'tier', 'approach'] as const)('stops it: %s', async (why) => {
    const { mate, visit, sounds, over } = await ready(brings('passedBy'), brings('waits', { stop: { why, text: 'It is waiting for you' } }, () => makeGlade(makeGuest(6), { balances: purse })))
    mate.start(draft({}, { searches: 9 }))
    await over()
    expect(bodies).toHaveLength(2)
    expect(mate.getRun()!.end).toMatchObject({ why, text: 'It is waiting for you.', waiting: 'guest-6' })
    expect(visit.welcome).toHaveBeenCalledOnce()
    expect(sounds.play).toHaveBeenLastCalledWith('mateNotices')
  })

  it.each([['noDraws', 'No searches left'], ['noBait', 'None of that bait left']] as const)('stops it when the server finds nothing to go on with: %s', async (why, text) => {
    const { mate, over } = await ready(brings('none', { guest: null, spent: {}, stop: { why, text } }))
    mate.start(draft())
    await over()
    expect(mate.getRun()).toMatchObject({ entries: [], end: { why, waiting: null } })
  })
})

describe('nothing is paid twice', () => {
  it('although the button is pressed again and again', async () => {
    const { mate, over } = await ready(brings('passedBy'))
    for (let i = 0; i < 5; i++) mate.start(draft({}, { searches: 1 }))
    await over()
    expect(bodies).toHaveLength(1)
  })

  it('and a stop waits for the guest who is on the way, and for nobody else', async () => {
    let open = () => undefined as void
    gate = new Promise((pass) => { open = pass })
    const { mate, over } = await ready(brings('joined'))
    mate.start(draft())
    mate.stop()
    expect(mate.getRun()!.state).toBe('stopping')
    open()
    await over()
    expect(bodies).toHaveLength(1)
    expect(mate.getRun()).toMatchObject({ entries: [{ outcome: 'joined' }], end: { why: 'told' } })
  })

  it('after a lost answer: it stops, and reads the cost from the purse', async () => {
    const { mate, over } = await ready(brings('passedBy'), () => { spend({ draw: 1, reed: 2 }); current = empty(); return { status: 500, body: {} } })
    mate.start(draft({}, { searches: 9 }))
    await over()
    expect(bodies).toHaveLength(2)
    expect(mate.getRun()).toMatchObject({ spent: { draw: 2, reed: 2 }, entries: [{ outcome: 'passedBy' }], end: { why: 'lost' } })
  })

  it('and says so when even the purse cannot be seen', async () => {
    const { mate, over } = await ready(() => { offline = true; return { status: 500, body: {} } })
    mate.start(draft())
    await over()
    expect(mate.getRun()!.end!.text).toContain('Have a look at your purse')
  })

  it('and a refusal is told in the words of the server', async () => {
    const { mate, over } = await ready(() => ({ status: 409, body: { error: { code: 'encounter_changed', message: 'Somebody else is here now' } } }))
    mate.start(draft())
    await over()
    expect(mate.getRun()).toMatchObject({ end: { why: 'refused', text: 'Somebody else is here now' } })
    expect(mate.getRun()!.spent.draw ?? 0).toBe(0)
  })
})

it('calls the player back through the title of the page, until they look', async () => {
  document.title = 'Hollowtide'
  const looking = vi.spyOn(document, 'hasFocus').mockReturnValue(false)
  const { mate, over } = await ready(brings('passedBy'))
  mate.start(draft({}, { searches: 1 }))
  await over()
  expect(document.title).toBe('The first mate has stopped')
  looking.mockReturnValue(true)
  dispatchEvent(new Event('focus'))
  expect(document.title).toBe('Hollowtide')
})
