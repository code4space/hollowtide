import { vi } from 'vitest'
import type { BattleEvent, BattleStep, BattleView, MateBody, MateView, VowStandView } from '@hollowtide/contracts'
import { makeBattle, mockApi, signedInHandlers } from './fixtures'

export const makeMate = (patch: Partial<MateView> = {}): MateView => ({
  stances: [
    { id: 'balanced', name: 'Steady', text: 'A bit of everything.', open: true, opensWith: null },
    { id: 'aggressive', name: 'Full sail', text: 'Hits first.', open: true, opensWith: null },
    { id: 'defensive', name: 'Hold fast', text: 'Nobody falls.', open: true, opensWith: null },
    { id: 'boss', name: 'Big game', text: 'Breaks Guards.', open: false, opensWith: 'Beat three Wardens' },
  ],
  blocked: null, ...patch,
})
export const makeVow = (patch: Partial<VowStandView> = {}): VowStandView => ({ id: 'nobodyFalls', name: 'Nobody Falls', text: 'All three stand at the end.', state: 'open', gauge: null, ...patch })

// Long enough to do something in the middle of it
const STRIKE: BattleEvent[] = [
  { t: 'move', unit: 'hero', id: 'nova', name: 'Nova', target: 'foe', style: 'ultimate', element: 'ember' },
  { t: 'damage', unit: 'foe', by: 'hero', amount: 5, absorbed: 0, hp: 95, barrier: 0, effect: 'normal', crit: false, source: 'hit' },
]
interface Options { battle?: Partial<BattleView>; endsAt?: number; more?: Parameters<typeof mockApi>[0] }

// A server with a first mate. Its line can be held, cut and overtaken
export function mockMate({ battle = {}, endsAt = 99, more = {} }: Options = {}) {
  let now = makeBattle({ mate: makeMate(), ...battle })
  let gate: Promise<void> | null = null
  let cuts = 0
  let isCountedAnyway = false
  let arrived = 0
  let boardIsLost = false
  const advance = (): BattleStep => {
    const version = now.version + 1
    now = { ...now, version, winner: version >= endsAt ? 0 : null }
    return { battle: now, events: STRIKE }
  }
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => (boardIsLost ? { status: 503, body: { error: { code: 'busy', message: 'Later' } } } : { body: { battle: now.winner === null ? now : null } }),
    'POST battles/b1/mate': (body) => ((body as MateBody).version === now.version
      ? { body: { ...advance(), mate: { action: { type: 'attack', target: 'foe' }, why: `Move ${now.version - 1}.` } } }
      : { status: 409, body: { error: { code: 'stale', message: 'The battle has moved on' } } }),
    'POST battles/b1/actions': () => ({ body: advance() }),
    'POST battles/b1/forfeit': () => { now = { ...now, winner: 1, version: now.version + 1 }; return { body: { battle: now, events: [{ t: 'end', winner: 1 }] } } },
    ...more,
  })
  const answer = globalThis.fetch as unknown as (request: Request) => Promise<Response>
  vi.stubGlobal('fetch', async (request: Request) => {
    if (!request.url.endsWith('/mate')) return answer(request)
    arrived += 1
    if (gate) await gate
    if (!cuts) return answer(request)
    cuts -= 1
    if (isCountedAnyway) await answer(request)
    throw new TypeError('Failed to fetch')
  })
  const orders = () => calls.filter(({ key }) => key === 'POST battles/b1/mate').map(({ body }) => body as MateBody)
  return {
    calls, orders,
    // Also those that never got an answer
    arrivals: () => arrived,
    // Holds every answer back until it is let go
    hold() {
      let letGo = () => {}
      gate = new Promise((open) => { letGo = () => { gate = null; open() } })
      return () => letGo()
    },
    cut(times: number, counted = false) { cuts = times; isCountedAnyway = counted },
    loseBoard(lost: boolean) { boardIsLost = lost },
    // Somebody else moved the fight on
    overtake() { now = { ...now, version: now.version + 5 } },
  }
}
