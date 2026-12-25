import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EncounterView, GachaState, OfferResult, VisitorView } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { createStore } from '../../../app/store'
import { mockApi } from '../../../test/fixtures'
import { baited, makeAnswer, makeGlade, makeGuest, refusedOnce } from '../../../test/guests'
import { markOffer, markSeen, openOffer } from './memory'
import { Visit } from './Visit'

const guest = makeGuest(3)
const laid = baited(guest)
const TOUCHES = [700, 1500]
// The guest takes a moment to decide
const THOUGHTS = 4000
let current: GachaState
// What the server answers, lost unless a test says otherwise
let answers: { draw?: GachaState; approach?: GachaState; offer?: OfferResult }
let visitors: VisitorView[] | null
// Requests that wait until the test lets them pass
let held: Map<string, () => void>
let holds: Set<string>
let turnedDown: boolean
let offline: boolean

const fail = (status: number, message: string) => ({ status, body: { error: { code: 'x', message } } })

async function arrive(here: EncounterView | null, patch: Partial<GachaState> = {}, seen = true) {
  current = makeGlade(here, patch)
  if (here && seen) markSeen(here)
  const lost = fail(500, 'Lost on the way')
  const calls = mockApi({
    'GET gacha': () => ({ body: current }),
    'GET gacha/visitors': () => (visitors ? { body: { visitors, tally: [], total: 1, page: 1, pageCount: 1 } } : fail(500, 'No book')),
    'POST gacha/draw': () => (answers.draw ? { body: answers.draw } : lost),
    'POST gacha/approach': () => (answers.approach ? { body: answers.approach } : lost),
    'POST gacha/offer': () => (turnedDown ? fail(409, 'Moved on') : answers.offer ? { body: answers.offer } : lost),
  })
  const answer = fetch
  vi.stubGlobal('fetch', async (request: Request) => {
    const key = `${request.method} ${new URL(request.url).pathname.replace('/api/', '')}`
    if (holds.has(key)) await new Promise<void>((pass) => held.set(key, pass))
    if (offline && key === 'GET gacha') throw new TypeError('offline')
    return answer(request)
  })
  const store = createStore()
  await store.dispatch(api.endpoints.getGacha.initiate())
  const visit = new Visit(store)
  visit.enter(current)
  const posts = () => calls.filter(({ key }) => key.startsWith('POST'))
  return { visit, posts }
}
const show = (visit: Visit) => visit.director.getSnapshot()
const letPass = async (key: string) => {
  await vi.waitFor(() => expect(held.has(key)).toBe(true))
  holds.delete(key)
  held.get(key)!()
}
const joined = [{ id: guest.id, species: guest.species, fate: 'joined', refusals: 0, cameAt: '2026-01-01T00:00:00Z' }] as VisitorView[]

beforeEach(() => {
  sessionStorage.clear()
  visitors = []
  held = new Map()
  holds = new Set()
  turnedDown = offline = false
  answers = { approach: makeGlade(laid) }
})
afterEach(() => vi.useRealTimers())

// Every ring has been touched, and only the answer is missing
async function offer(visit: Visit, who = laid) {
  visit.director.approach(who, 'reed')
  await visit.finish(TOUCHES)
}

it('is free again when the player came back during the check', async () => {
  const { visit } = await arrive(null)
  holds.add('GET gacha')
  void visit.search()
  await vi.waitFor(() => expect(visit.getTrouble().checking).toBe(true))
  visit.leave()
  visit.enter(current)
  await letPass('GET gacha')
  await vi.waitFor(() => expect(visit.getTrouble().checking).toBe(false))
  expect(show(visit)).toMatchObject({ act: { kind: 'rest' }, ready: true })
})

it('keeps an answer for the player who left before it was known', async () => {
  const { visit } = await arrive(laid)
  current = makeGlade(null)
  visitors = joined
  holds.add('GET gacha/visitors')
  void offer(visit)
  await vi.waitFor(() => expect(held.has('GET gacha/visitors')).toBe(true))
  visit.leave()
  await letPass('GET gacha/visitors')
  await vi.waitFor(() => expect(visit.getTrouble().checking).toBe(false))
  expect(openOffer()?.charm).toBe('reed')

  visit.enter(current)
  await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'answer', result: { caught: true } }))
  expect(openOffer()).toBeNull()
})

it('does not claim anything while nobody can say who joined', async () => {
  const { visit } = await arrive(laid)
  current = makeGlade(null)
  visitors = null
  await offer(visit)
  expect(show(visit).act.kind).toBe('rest')
  expect(visit.getTrouble()).toMatchObject({ checking: false, error: { status: 500 } })
  expect(openOffer()).not.toBeNull()
})

it('accepts nothing new until the check is over', async () => {
  const { visit, posts } = await arrive(laid)
  current = makeGlade(null)
  visitors = joined
  holds.add('GET gacha/visitors')
  void offer(visit)
  await vi.waitFor(() => expect(held.has('GET gacha/visitors')).toBe(true))
  await visit.search()
  await visit.begin(guest, 'shell')
  expect(posts()).toHaveLength(1)
  expect(visit.getTrouble().checking).toBe(true)
  await letPass('GET gacha/visitors')
  await vi.waitFor(() => expect(show(visit).act.kind).toBe('answer'))
})

it('never tells a refusal that belongs to another tab', async () => {
  const { visit } = await arrive(laid)
  current = makeGlade(refusedOnce(guest))
  turnedDown = true
  await offer(visit)
  expect(show(visit).act.kind).toBe('rest')
  expect(visit.getTrouble().error).toMatchObject({ status: 409 })
})

it('sends the same touches again when nobody has heard them', async () => {
  const { visit, posts } = await arrive(laid)
  await offer(visit)
  expect(visit.getTrouble()).toMatchObject({ unheard: true, checking: false })
  answers.offer = makeAnswer(true, makeGlade(null))
  await vi.waitFor(() => expect(show(visit).ready).toBe(true))
  await visit.retry()
  await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'answer', result: { caught: true } }), THOUGHTS)
  expect(posts().map(({ body }) => (body as { touches?: number[] }).touches)).toEqual([TOUCHES, TOUCHES])
})

it('sends them by itself after a reload', async () => {
  markOffer({ guest: laid, charm: 'reed', touches: TOUCHES })
  answers.offer = makeAnswer(false, makeGlade(refusedOnce(guest)))
  const { visit, posts } = await arrive(laid)
  await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'answer', result: { caught: false } }), THOUGHTS)
  expect(posts()).toHaveLength(1)
})

it('tells an escape that was never heard of', async () => {
  markOffer({ guest: laid, charm: 'reed', touches: TOUCHES })
  visitors = [{ ...joined[0]!, fate: 'escaped' }]
  const { visit } = await arrive(null)
  await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'answer', result: { caught: false, escaped: true } }))
})

describe('an approach', () => {
  const sent = (posts: () => { key: string; body?: unknown }[]) => posts().map(({ key, body }) => [key.replace('POST gacha/', ''), body])

  it('lays the bait once, then waits for the rings', async () => {
    const { visit, posts } = await arrive(guest)
    await visit.begin(guest, 'reed')
    await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'approach', guest: { approach: { charm: 'reed' } } }))
    expect(sent(posts)).toEqual([['approach', { encounterId: guest.id, charm: 'reed', refusals: 0 }]])
  })

  it('goes on with the bait that already lies there', async () => {
    const { visit, posts } = await arrive(laid)
    await visit.begin(laid, 'shell')
    expect(show(visit).act).toMatchObject({ kind: 'approach', charm: 'reed' })
    expect(posts()).toHaveLength(0)
  })

  it('lets the lead do it without a single ring', async () => {
    const { visit, posts } = await arrive(guest)
    answers.offer = makeAnswer(true, makeGlade(null))
    await visit.entrust(guest, 'reed')
    expect(sent(posts).at(-1)).toEqual(['offer', { encounterId: guest.id, refusals: 0, touches: null }])
  })

  it('needs no rings for a moon', async () => {
    const { visit, posts } = await arrive(guest)
    answers = { approach: makeGlade(baited(guest, 'moon')), offer: makeAnswer(true, makeGlade(null)) }
    await visit.begin(guest, 'moon')
    expect(sent(posts).at(-1)).toEqual(['offer', { encounterId: guest.id, refusals: 0, touches: [] }])
  })

  it('is not left behind by a new search', async () => {
    const { visit, posts } = await arrive(laid)
    await visit.search()
    expect(posts()).toHaveLength(0)
  })
})

it('scatters bait and names who came', async () => {
  const { visit, posts } = await arrive(null)
  answers.draw = makeGlade(guest)
  await visit.search('shell')
  expect(posts()[0]!.body).toEqual({ currentEncounterId: null, lure: 'shell' })
  await vi.waitFor(() => expect(show(visit).act).toMatchObject({ kind: 'reveal', guest: { id: guest.id } }), 3000)
})

it('introduces somebody the player has not seen arrive', async () => {
  const { visit } = await arrive(guest, {}, false)
  await vi.waitFor(() => expect(show(visit).act.kind).toBe('reveal'))
})
