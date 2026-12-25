import { beforeEach, expect, it, vi } from 'vitest'
import type { EncounterView, GachaState, VisitorView } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { createStore } from '../../../app/store'
import { mockApi } from '../../../test/fixtures'
import { makeGlade, makeGuest, refusedOnce } from '../../../test/guests'
import { markSeen, openOffer } from './memory'
import { Visit } from './Visit'

const guest = makeGuest(3)
let current: GachaState
let visitors: VisitorView[] | null
// Requests that wait until the test lets them pass
let held: Map<string, () => void>
let holds: Set<string>
let turnedDown: boolean
let offline: boolean

const fail = (status: number, message: string) => ({ status, body: { error: { code: 'x', message } } })

async function arrive(guests: EncounterView[]) {
  current = makeGlade(guests)
  markSeen(guests)
  const calls = mockApi({
    'GET gacha': () => ({ body: current }),
    'GET gacha/visitors': () => (visitors ? { body: { visitors, tally: [], total: 1, page: 1, pageCount: 1 } } : fail(500, 'No book')),
    'POST gacha/draw': () => fail(500, 'Lost on the way'),
    'POST gacha/throw': () => (turnedDown ? fail(409, 'Moved on') : fail(500, 'Lost on the way')),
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
})

it('is free again when the player came back during the check', async () => {
  const { visit } = await arrive([])
  holds.add('GET gacha')
  void visit.search(false)
  await vi.waitFor(() => expect(visit.getTrouble().checking).toBe(true))
  visit.leave()
  visit.enter(current)
  await letPass('GET gacha')
  await vi.waitFor(() => expect(visit.getTrouble().checking).toBe(false))
  expect(show(visit)).toMatchObject({ act: { kind: 'rest' }, ready: true })
})

it('keeps an answer for the player who left before it was known', async () => {
  const { visit } = await arrive([guest])
  current = makeGlade([])
  visitors = joined
  holds.add('GET gacha/visitors')
  void visit.offer(guest, 'reed')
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
  const { visit } = await arrive([guest])
  current = makeGlade([])
  visitors = null
  await visit.offer(guest, 'reed')
  expect(show(visit).act.kind).toBe('rest')
  expect(visit.getTrouble()).toMatchObject({ checking: false, error: { status: 500 } })
  expect(openOffer()).not.toBeNull()
})

it('accepts nothing new until the check is over', async () => {
  const { visit, posts } = await arrive([guest])
  current = makeGlade([])
  visitors = joined
  holds.add('GET gacha/visitors')
  void visit.offer(guest, 'reed')
  await vi.waitFor(() => expect(held.has('GET gacha/visitors')).toBe(true))
  await visit.search(false)
  await visit.offer(guest, 'shell')
  expect(posts()).toHaveLength(1)
  expect(visit.getTrouble().checking).toBe(true)
  await letPass('GET gacha/visitors')
  await vi.waitFor(() => expect(show(visit).act.kind).toBe('answer'))
})

it('never tells a refusal that belongs to another tab', async () => {
  const { visit } = await arrive([guest])
  current = makeGlade([refusedOnce(guest)])
  turnedDown = true
  await visit.offer(guest, 'reed')
  expect(show(visit).act.kind).toBe('rest')
  expect(visit.getTrouble().error).toMatchObject({ status: 409 })
})

it('tells the charm that was spent, not the one that was turned down', async () => {
  const { visit } = await arrive([guest])
  // The check fails too, so the pearl stays a riddle
  offline = true
  await visit.offer(guest, 'pearl')
  expect(openOffer()?.charm).toBe('pearl')

  offline = false
  turnedDown = true
  current = makeGlade([refusedOnce(guest)])
  await visit.offer(guest, 'reed')
  expect(show(visit).act).toMatchObject({ kind: 'answer', charm: 'pearl', result: { caught: false } })
})
