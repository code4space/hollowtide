import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleEvent, DuelStep, DuelView } from '@hollowtide/contracts'
import { creature, friends, isListening, lobby, makeDuel, makeStep, makeUnit, mockApi, player, say, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { createStore } from '../../app/store'
import { duelHeard, duelLoaded } from './duelSlice'

type Handlers = typeof signedInHandlers
const trio = { ...player, loadout: ['c1', 'c2', 'c3'] }
const crew: Handlers = {
  ...signedInHandlers,
  'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: trio } }),
  'GET player': () => ({ body: trio }),
}

async function open(path: string, handlers: Handlers = {}) {
  const calls = mockApi({ ...crew, ...handlers })
  const app = renderApp(path)
  await waitFor(() => expect(isListening()).toBe(true))
  await act(async () => say({ t: 'ready' }))
  await waitFor(() => expect(app.store.getState().duel.line).toBe('open'))
  return { ...app, calls, bodyOf: (key: string) => calls.find((call) => call.key === key)?.body }
}
const hear = (step: DuelStep) => act(async () => say({ t: 'duel', step }))
const button = async (id: string) => (await screen.findByTestId(id)) as HTMLButtonElement
const press = async (id: string) => {
  await waitFor(async () => expect((await button(id)).disabled).toBe(false))
  fireEvent.click(await button(id))
}

describe('the duel lobby', () => {
  it('shows the rating and needs three driftkin', async () => {
    await open('/duel', { 'POST auth/refresh': signedInHandlers['POST auth/refresh']!, 'GET player': signedInHandlers['GET player']! })
    expect((await screen.findByTestId('duel-rating')).textContent).toBe('1016')
    expect((await screen.findByTestId('duelists-hint')).textContent).toContain('Pick 2 more')
    expect((await button('duel-search')).disabled).toBe(true)
    expect((await button('make-code')).disabled).toBe(true)
  })

  it('waits for the live line before anyone can be called', async () => {
    mockApi(crew)
    renderApp('/duel')
    expect(await screen.findByTestId('duel-offline')).toBeTruthy()
    expect((await button('duel-search')).disabled).toBe(true)
  })

  it('looks for a rival and can stop', async () => {
    const { bodyOf } = await open('/duel', {
      'POST duels/search': () => ({ body: { ...lobby, searching: 0 } }),
      'DELETE duels/search': () => ({ body: lobby }),
    })
    await press('duel-search')
    expect((await screen.findByTestId('searching')).textContent).toContain('0:0')
    expect(bodyOf('POST duels/search')).toEqual({ creatureIds: ['c1', 'c2', 'c3'] })
    await press('duel-stop')
    expect(await screen.findByTestId('duel-search')).toBeTruthy()
  })

  it('makes a code, and joins with one', async () => {
    const { bodyOf } = await open('/duel', {
      'POST duels/invite': () => ({ body: { ...lobby, invite: { code: 'ABC234', friend: null, expiresIn: 600_000 } } }),
      'POST duels/join': () => ({ status: 404, body: { error: { code: 'not_found', message: 'That code is not open any more' } } }),
    })
    await press('make-code')
    expect((await screen.findByTestId('duel-code')).textContent).toBe('ABC234')
    expect(bodyOf('POST duels/invite')).toEqual({ creatureIds: ['c1', 'c2', 'c3'], friendshipId: null })
    fireEvent.change(screen.getByTestId('join-code'), { target: { value: ' xyz789' } })
    await press('join-duel')
    expect(await screen.findByText('That code is not open any more')).toBeTruthy()
    expect(bodyOf('POST duels/join')).toMatchObject({ code: 'XYZ789' })
  })

  it('answers a call from a friend', async () => {
    const call = { id: 'i1', code: 'ABC234', from: { username: 'Rowan', title: null, rating: 990 }, expiresIn: 500_000 }
    const { bodyOf, calls } = await open('/duel', {
      'GET duels/lobby': () => ({ body: { ...lobby, calls: [call] } }),
      'POST duels/join': () => ({ body: lobby }),
      'DELETE duels/calls/i1': () => ({ body: lobby }),
    })
    await press('call-accept')
    await waitFor(() => expect(bodyOf('POST duels/join')).toMatchObject({ code: 'ABC234' }))
    await waitFor(() => expect(screen.queryByTestId('duel-call')).toBeNull())
    expect(calls.some(({ key }) => key === 'DELETE duels/calls/i1')).toBe(false)
  })
})

describe('the ring', () => {
  const sign = () => screen.getByLabelText('The corner opposite')

  it('says who is waiting in the corner opposite', async () => {
    let now = { ...lobby, searching: null as number | null }
    await open('/duel', { 'GET duels/lobby': () => ({ body: now }), 'POST duels/search': () => { now = { ...now, searching: 65_000 }; return { body: now } } })
    await screen.findByTestId('duel-search')
    expect(sign().textContent).toContain('Nobody yet')
    await waitFor(async () => expect((await button('duel-search')).disabled).toBe(false))
    fireEvent.keyDown(window, { key: 'g' })
    await screen.findByTestId('searching')
    expect(sign().dataset).toMatchObject({ lit: 'true', mood: 'search' })
    expect(sign().textContent).toContain('1:05')
  })

  it('shows a running duel there, and nobody new can be called', async () => {
    await open('/duel')
    await screen.findByTestId('duel-search')
    await hear(makeStep(makeDuel()))
    expect((await screen.findByTestId('return-duel')).getAttribute('href')).toBe('/duel/battle')
    expect(sign().textContent).toContain('Rowan is waiting')
    expect((await button('duel-search')).disabled).toBe(true)
  })

  it('takes somebody out of the corner, whatever page the roster shows', async () => {
    await open('/duel', {
      'GET roster/c2': () => ({ body: { ...creature, id: 'c2' } }),
      'GET roster/c3': () => ({ body: { ...creature, id: 'c3' } }),
      'GET roster': () => ({ body: { creatures: [], total: 60, page: 2, pageCount: 3 } }),
    })
    fireEvent.click(await screen.findByTestId('choose-team'))
    fireEvent.click(await screen.findByTestId('remove-c2'))
    expect((await button('team-done')).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('modal-close'))
    expect((await screen.findByTestId('duelists-hint')).textContent).toContain('Pick 1 more')
    expect((await button('duel-search')).disabled).toBe(true)
  })

  it('keeps an open code and a call on the page together', async () => {
    const call = { id: 'i1', code: 'XYZ789', from: { username: 'Wren', title: null, rating: 990 }, expiresIn: 500_000 }
    await open('/duel', { 'GET duels/lobby': () => ({ body: { ...lobby, calls: [call], invite: { code: 'ABC234', friend: null, expiresIn: 60_000 } } }) })
    expect((await screen.findByTestId('duel-code')).textContent).toBe('ABC234')
    expect(sign().textContent).toContain('Wren calls you')
    expect(screen.getByTestId('join-code')).toBeTruthy()
  })
})

describe('friends', () => {
  const rowan = { id: 'f1', username: 'Rowan', title: null, rating: 990, trainerLevel: 4 }

  it('accepts a request and calls whoever is here', async () => {
    const asked = { ...friends, received: [{ id: 'f1', username: 'Rowan', title: null }] }
    const { bodyOf } = await open('/duel', {
      'GET friends': () => ({ body: asked }),
      'POST friends/f1/accept': () => ({ body: { ...friends, friends: [{ ...rowan, status: 'online' }, { ...rowan, id: 'f2', username: 'Wren', status: 'offline' }] } }),
      'POST duels/invite': () => ({ body: { ...lobby, invite: { code: 'ABC234', friend: 'Rowan', expiresIn: 600_000 } } }),
    })
    await press('friend-accept')
    const calls = (await screen.findAllByTestId('friend-invite')) as HTMLButtonElement[]
    expect(calls.map(({ disabled }) => disabled)).toEqual([false, true])
    fireEvent.click(calls[0]!)
    expect((await screen.findByTestId('open-invite')).textContent).toContain('Waiting for Rowan')
    expect(screen.queryByTestId('duel-code')).toBeNull()
    expect(bodyOf('POST duels/invite')).toMatchObject({ friendshipId: 'f1' })
  })

  it('shows the flag a friend flies, and nothing for who has none', async () => {
    const flag = { id: 'harrowhull', name: 'The Torn Jack', gilded: true }
    await open('/duel', { 'GET friends': () => ({ body: { ...friends, friends: [{ ...rowan, status: 'online', flag }, { ...rowan, id: 'f2', username: 'Wren', status: 'online', flag: null }] } }) })
    const [flies, bare] = await screen.findAllByTestId('friend')
    expect(within(flies!).getByRole('img', { name: 'Flies The Torn Jack, with gold thread' })).toBeTruthy()
    expect(within(bare!).queryByRole('img')).toBeNull()
  })

  it('explains a name that does not exist, and asks before parting', async () => {
    const { calls } = await open('/duel', {
      'GET friends': () => ({ body: { ...friends, friends: [{ ...rowan, status: 'dueling' }] } }),
      'POST friends': () => ({ status: 404, body: { error: { code: 'not_found', message: 'Nobody goes by that name' } } }),
      'DELETE friends/f1': () => ({ body: friends }),
    })
    expect((await screen.findByTestId('friend')).textContent).toContain('In a duel')
    fireEvent.change(screen.getByTestId('friend-name'), { target: { value: 'nobody' } })
    await press('friend-add')
    expect(await screen.findByText('Nobody goes by that name')).toBeTruthy()
    await press('friend-remove')
    expect(calls.some(({ key }) => key === 'DELETE friends/f1')).toBe(false)
    await press('friend-remove-confirm')
    expect(await screen.findByTestId('no-friends')).toBeTruthy()
  })
})

describe('anywhere in the game', () => {
  it('rings when a friend calls, and steps aside once declined', async () => {
    let calls = [{ id: 'i1', code: 'ABC234', from: { username: 'Rowan', title: null, rating: 990 }, expiresIn: 500_000 }]
    await open('/', {
      'GET duels/lobby': () => ({ body: { ...lobby, calls } }),
      'DELETE duels/calls/i1': () => { calls = []; return { body: lobby } },
    })
    const notice = await screen.findByTestId('notice-call')
    expect(notice.textContent).toContain('Rowan calls you')
    expect((await screen.findByTestId('hub-duel')).textContent).toContain('1 waiting for you')
    fireEvent.click(screen.getByText('Decline'))
    await waitFor(() => expect(screen.queryByTestId('notice-call')).toBeNull())
  })

  it('leads into a duel the moment it starts, and back into a running one', async () => {
    const { router } = await open('/collection')
    const duel = makeDuel()
    await hear(makeStep(duel, { opening: duel.battle, events: [{ t: 'turn', unit: 'hero' }] }))
    expect(await screen.findByTestId('screen-battle')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/duel/battle')
    await act(() => router.navigate('/collection'))
    expect((await screen.findByTestId('notice-duel')).textContent).toContain('Rowan')
    await act(() => router.navigate('/'))
    expect(await screen.findByTestId('hub-return-duel')).toBeTruthy()
    expect(screen.queryByTestId('notice-duel')).toBeNull()
  })

  it('stops listening when too many tabs are open', async () => {
    const { store } = await open('/collection')
    await act(async () => say({ t: 'replaced' }))
    fireEvent.click(await screen.findByText('Use this tab'))
    await waitFor(() => expect(isListening()).toBe(true))
    await act(async () => say({ t: 'ready' }))
    await waitFor(() => expect(store.getState().duel.line).toBe('open'))
  })
})

describe('a duel on screen', () => {
  const running = (duel: DuelView, handlers: Handlers = {}) => open('/duel/battle', { 'GET duels/current': () => ({ body: { duel } }), ...handlers })
  const strike: BattleEvent[] = [
    { t: 'move', unit: 'hero', id: 'attack', name: 'Attack', target: 'rival', style: 'melee', element: null },
    { t: 'damage', unit: 'rival', amount: 30, hp: 70, barrier: 0, absorbed: 0, crit: false, effect: 'normal', source: 'hit' } as unknown as BattleEvent,
    { t: 'turn', unit: 'rival' },
  ]
  const after = (patch: Partial<DuelView> = {}) => makeDuel(patch, { version: 1, activeUnit: 'rival', units: [makeUnit('hero', 0), makeUnit('rival', 1, { hp: 70, skills: [], ultimate: null })] })

  it('sends only the choice, and plays an answer once although it arrives twice', async () => {
    const step = makeStep(after(), { events: strike })
    const { bodyOf, store } = await running(makeDuel(), { 'POST duels/d1/actions': () => ({ body: step }) })
    fireEvent.click(await screen.findByTestId('command-attack'))
    fireEvent.click(await screen.findByTestId('command-target-rival'))
    await hear(step)
    expect(await screen.findByText('70/100')).toBeTruthy()
    expect(bodyOf('POST duels/d1/actions')).toEqual({ version: 0, action: { type: 'attack', target: 'rival' } })
    expect((await screen.findByTestId('battle-waiting')).textContent).toBe('Rowan is choosing...')
    expect(store.getState().duel.steps).toEqual([])
    expect(screen.getAllByText(/takes 30 damage/)).toHaveLength(1)
  })

  it('shows why a move was refused, and leaves the board alone', async () => {
    await running(makeDuel(), { 'POST duels/d1/actions': () => ({ status: 422, body: { error: { code: 'illegal_action', message: 'Pick a standing enemy' } } }) })
    fireEvent.click(await screen.findByTestId('command-defend'))
    expect(await screen.findByText('Pick a standing enemy')).toBeTruthy()
    expect(await screen.findByTestId('command-attack')).toBeTruthy()
    expect(screen.getAllByText('100/100')).toHaveLength(2)
  })

  it('catches up when the duel moved on without it', async () => {
    let duel = makeDuel()
    await open('/duel/battle', {
      'GET duels/current': () => ({ body: { duel } }),
      'POST duels/d1/actions': () => { duel = after(); return { status: 409, body: { error: { code: 'stale_duel', message: 'Old' } } } },
    })
    fireEvent.click(await screen.findByTestId('command-defend'))
    expect(await screen.findByText('70/100')).toBeTruthy()
    expect(screen.queryByText('Old')).toBeNull()
  })

  it('keeps the opponent in view: the clock, an absence, a missed turn', async () => {
    await running(makeDuel({ turnLeft: 30_000 }))
    expect((await screen.findByTestId('turn-clock')).textContent).toMatch(/Your turn, (30|29) seconds left/)
    await hear(makeStep(makeDuel({ opponentAway: 42_000 })))
    expect((await screen.findByTestId('opponent-away')).textContent).toMatch(/Rowan lost the connection and has 4[12]s/)
    await hear(makeStep(after({ missesLeft: 2 }), { events: strike, missed: 0 }))
    expect((await screen.findByTestId('missed-turn')).textContent).toContain('2 more in a row')
    expect(screen.queryByTestId('opponent-away')).toBeNull()
  })

  it.each([
    [{ ending: 'battle', ratingChange: 16 }, 0, 'YOU WIN', '+16'],
    [{ ending: 'left', ratingChange: -16 }, 1, 'YOU LOSE', 'away for too long'],
    [{ ending: 'timeout', ratingChange: 9 }, 0, 'YOU WIN', 'let the clock run out'],
    [{ ending: 'void', ratingChange: 0 }, null, 'NO RESULT', 'counts for nobody'],
  ] as const)('tells how it ended: %o', async (result, winner, title, detail) => {
    const rewards = winner === 0 ? { trainerExp: 0, creatures: [], exiled: null, story: [], balances: { draw: 2 }, summary: [], stirring: [] } : null
    await running(makeDuel({ result, turnLeft: null }, { winner, activeUnit: null, rewards }))
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(title)
    expect((await screen.findByTestId('duel-verdict')).textContent).toContain(detail)
    expect(screen.queryByText(/Trainer EXP/)).toBeNull()
    expect(screen.getByTestId('result-duels').getAttribute('href')).toBe('/duel')
  })

  it('forfeits only after a second look', async () => {
    const lost = makeDuel({ result: { ending: 'forfeit', ratingChange: -16 }, turnLeft: null }, { version: 1, winner: 1, activeUnit: null })
    await running(makeDuel(), { 'POST duels/d1/forfeit': () => ({ body: makeStep(lost, { events: [{ t: 'end', winner: 1 }] }) }) })
    fireEvent.click(await screen.findByTestId('forfeit'))
    expect(await screen.findByText(/Your opponent wins/)).toBeTruthy()
    fireEvent.click(await screen.findByTestId('forfeit-confirm'))
    expect((await screen.findByTestId('duel-verdict')).textContent).toContain('You gave up')
  })

  it('says so when no duel is running', async () => {
    await open('/duel/battle')
    expect(await screen.findByText('No duel is running')).toBeTruthy()
  })
})

describe('order of arrival', () => {
  const versionOf = (store: ReturnType<typeof createStore>) => store.getState().duel.view?.battle.version
  it('never steps back to an older state', () => {
    const store = createStore()
    store.dispatch(duelHeard(makeStep(makeDuel({}, { version: 3 }))))
    store.dispatch(duelHeard(makeStep(makeDuel({}, { version: 2 }))))
    expect(versionOf(store)).toBe(3)
    store.dispatch(duelLoaded({ view: makeDuel({}, { version: 1 }), askedAt: Date.now() - 1000, heardAt: Date.now() }))
    expect(versionOf(store)).toBe(3)
    store.dispatch(duelLoaded({ view: null, askedAt: Date.now() + 1000, heardAt: Date.now() + 1100 }))
    expect(versionOf(store)).toBeUndefined()
  })
})
