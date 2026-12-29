import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { settingsChanged, type BattleSpeed } from '../../settings/settingsSlice'
import { makeMate, mockMate } from '../../../test/helm'
import { makeBattle } from '../../../test/fixtures'
import { listen } from '../../../test/heard'
import { renderApp } from '../../../test/renderApp'
import { battleStarted } from '../battleSlice'

async function enter(options: Parameters<typeof mockMate>[0] = {}, speed: BattleSpeed = 'skip') {
  const server = mockMate(options)
  const app = renderApp('/battle')
  act(() => void app.store.dispatch(settingsChanged({ battleSpeed: speed })))
  await screen.findByTestId('command-attack', {}, { timeout: 25_000 })
  await act(async () => {})
  return { ...server, ...app }
}
// Browsers click the focused button on Enter
const key = (name: string) => act(async () => {
  const target = document.activeElement ?? document.body
  const unused = fireEvent.keyDown(target, { key: name })
  if (name === 'Enter' && unused && target instanceof HTMLButtonElement) fireEvent.click(target)
})
const click = async (id: string) => { fireEvent.click(await screen.findByTestId(id)); await act(async () => {}) }
const call = async (stance = 'balanced') => { await click('mate-button'); await click(`stance-${stance}`) }
const isSteering = () => screen.queryByTestId('mate-release') !== null
const isLive = () => document.querySelector('.deck')?.getAttribute('data-live') === 'true'
// Longer than the mate ever takes to think
const aWhile = () => act(async () => { await new Promise((done) => setTimeout(done, 900)) })

describe('calling the first mate', () => {
  it('plays move after move with its reasons, until the fight is over', async () => {
    const { orders } = await enter({ endsAt: 4 })
    expect(orders()).toHaveLength(0)
    await call('aggressive')
    expect(screen.getByTestId('mate-order').textContent).toContain('Full sail')
    await screen.findByText('Move 1.')
    await screen.findByTestId('screen-result')
    expect(orders()).toEqual([1, 2, 3].map((version) => ({ version, stance: 'aggressive' })))
  })

  it('never starts by itself', async () => {
    const { orders } = await enter()
    await aWhile()
    expect(orders()).toHaveLength(0)
    expect(isLive()).toBe(true)
  })

  it('is called and told off with keys alone', async () => {
    const { orders } = await enter()
    await key('h')
    expect(screen.getByTestId('mate-board').contains(document.activeElement)).toBe(true)
    await key('3')
    await waitFor(() => expect(orders()[0]).toEqual({ version: 1, stance: 'defensive' }))
    await key('Escape')
    expect(isSteering()).toBe(false)
    expect(screen.queryByTestId('battle-menu-sheet')).toBeNull()
  })

  it('keeps a closed order closed, and says what opens it', async () => {
    const { orders } = await enter()
    await click('mate-button')
    const closed = screen.getByTestId('stance-boss')
    expect(closed.getAttribute('aria-disabled')).toBe('true')
    expect(closed.textContent).toContain('Beat three Wardens')
    fireEvent.click(closed)
    await aWhile()
    expect(orders()).toHaveLength(0)
  })

  it('says in one line why a fight has to be fought by hand', async () => {
    const { orders } = await enter({ battle: { mate: makeMate({ blocked: 'Wardens want to meet you.' }) } })
    await click('mate-button')
    expect(screen.getByText(/Wardens want to meet you\./)).toBeTruthy()
    await click('stance-balanced')
    await aWhile()
    expect(orders()).toHaveLength(0)
    await click('mate-back')
    expect(screen.getByTestId('command-attack')).toBeTruthy()
  })

  it('has no wheel where nobody could take it', async () => {
    await enter({ battle: { mate: null } })
    expect(screen.queryByTestId('mate-button')).toBeNull()
  })
})

describe('taking the wheel back', () => {
  it('works while it is still thinking', async () => {
    const { orders } = await enter()
    await call()
    await key('Escape')
    await aWhile()
    expect(orders()).toHaveLength(0)
    expect(isLive()).toBe(true)
  })

  it.each([['a card', () => click('command-attack')], ['Escape', () => key('Escape')], ['the button', () => click('mate-release')]])('works with %s while the answer is on its way', async (_way, take) => {
    const { orders, hold, arrivals } = await enter()
    const letGo = hold()
    await call()
    await waitFor(() => expect(arrivals()).toBe(1))
    await take()
    expect(isSteering()).toBe(false)
    letGo()
    await waitFor(() => expect(isLive()).toBe(true))
    await aWhile()
    // That one move still counts
    expect(orders()).toHaveLength(1)
  })

  it('lets a running move end in peace, then hands over', async () => {
    const { orders } = await enter({}, '1x')
    await call()
    await screen.findByText('Move 1.')
    await click('command-attack')
    expect(screen.getByText('The wheel is yours after this move.', { selector: '.deck *' })).toBeTruthy()
    expect(isLive()).toBe(false)
    await waitFor(() => expect(isLive()).toBe(true))
    await aWhile()
    expect(orders()).toHaveLength(1)
  })

  it('leaves no word of the mate behind for the own next move', async () => {
    await enter({}, '1x')
    await call()
    await screen.findByText('Move 1.')
    await key('Escape')
    await waitFor(() => expect(isLive()).toBe(true))
    await key('5')
    await key('Enter')
    expect(isLive()).toBe(false)
    expect(screen.queryByText('The wheel is yours after this move.')).toBeNull()
  })

  it('changes the order at any time without stopping', async () => {
    const { orders } = await enter()
    await call('balanced')
    await waitFor(() => expect(orders().length).toBeGreaterThan(0))
    await click('mate-order')
    await click('stance-defensive')
    await waitFor(() => expect(orders().at(-1)?.stance).toBe('defensive'))
    expect(isSteering()).toBe(true)
  })

  it('makes room for a forfeit in the middle of it all', async () => {
    const { calls } = await enter()
    await call()
    await click('forfeit')
    await click('forfeit-confirm')
    await screen.findByTestId('screen-result')
    expect(calls.filter(({ key: asked }) => asked.endsWith('forfeit'))).toHaveLength(1)
  })
})

describe('what the first mate sounds like', () => {
  afterEach(() => vi.restoreAllMocks())
  const said = (sounds: ReturnType<typeof listen>) => sounds.names().filter((name) => name.startsWith('mate'))

  it('takes the wheel once, whatever is ordered, and gives it back once', async () => {
    const sounds = listen()
    await enter()
    await call()
    await click('mate-order')
    await click('stance-defensive')
    expect(said(sounds)).toEqual(['mateTakes'])
    await key('Escape')
    await aWhile()
    expect(said(sounds)).toEqual(['mateTakes', 'mateGives'])
  })

  it('raps on the rail when it stops by itself', async () => {
    const sounds = listen()
    const { overtake } = await enter()
    overtake()
    await call()
    await waitFor(() => expect(isSteering()).toBe(false))
    expect(said(sounds)).toEqual(['mateTakes', 'mateNotices'])
  })
})

describe('when something goes wrong', () => {
  it('stops and shows the board of the server when the fight had moved on', async () => {
    const { orders, overtake } = await enter()
    overtake()
    await call()
    await screen.findByText('The battle had moved on. Resumed from the server.')
    expect(isSteering()).toBe(false)
    await aWhile()
    expect(orders()).toHaveLength(1)
  })

  it('goes on from where the server is when only the answer got lost', async () => {
    const { orders, cut } = await enter()
    cut(1, true)
    await call()
    await screen.findByText('The line went dead for a moment. The fight went on.')
    await waitFor(() => expect(orders().length).toBeGreaterThan(1))
    // Nothing was played twice
    expect(orders().slice(0, 2).map(({ version }) => version)).toEqual([1, 2])
    expect(isSteering()).toBe(true)
  })

  it('gives the wheel back when the line stays dead', async () => {
    const { cut, arrivals } = await enter()
    cut(9)
    await call()
    await waitFor(() => expect(isSteering()).toBe(false))
    await waitFor(() => expect(isLive()).toBe(true))
    expect(screen.getByText('Cannot reach the server. Check your connection.')).toBeTruthy()
    expect(arrivals()).toBe(2)
  })

  it('never goes back to the first board when it cannot look', async () => {
    const { calls, cut, loseBoard, arrivals } = await enter()
    await call()
    await waitFor(() => expect(arrivals()).toBeGreaterThan(1))
    loseBoard(true)
    cut(9)
    await waitFor(() => expect(isSteering()).toBe(false), { timeout: 5000 })
    await waitFor(() => expect(isLive()).toBe(true))
    loseBoard(false)
    await key('1')
    await key('1')
    const [move] = await waitFor(() => { const moves = calls.filter(({ key: sent }) => sent === 'POST battles/b1/actions'); expect(moves).toHaveLength(1); return moves })
    expect((move!.body as { version: number }).version).toBeGreaterThan(1)
  })

  it('keeps the keys of the cards still while its board lies over them', async () => {
    const { calls } = await enter()
    await click('mate-button')
    await key('7')
    expect(screen.getByTestId('stance-balanced')).toBeTruthy()
    expect(calls.filter(({ key: sent }) => sent === 'POST battles/b1/actions')).toHaveLength(0)
  })

  it('tells how it ended to somebody who has left the page', async () => {
    const { hold, router, arrivals } = await enter({ endsAt: 2 })
    const letGo = hold()
    await call()
    await waitFor(() => expect(arrivals()).toBe(1))
    await act(() => router.navigate('/settings'))
    await screen.findByTestId('screen-settings')
    letGo()
    await screen.findByText(/You won, and everything is saved\./)
  })
})

describe('starting by itself', () => {
  const next = (patch = {}) => ({ battle: makeBattle({ id: 'b2', mate: makeMate(), ...patch }), events: [] })
  async function withHabit() {
    const app = await enter()
    await click('mate-button')
    expect(screen.getByTestId<HTMLInputElement>('mate-keeps').checked).toBe(false)
    await click('mate-keeps')
    return app
  }

  it('does so in the next ordinary fight once it was asked to', async () => {
    const { store } = await withHabit()
    await click('stance-balanced')
    act(() => void store.dispatch(battleStarted(next())))
    await waitFor(() => expect(isSteering()).toBe(true))
  })

  it('says so when a fight begins in its hands', async () => {
    const { store } = await withHabit()
    await click('stance-balanced')
    const sounds = listen()
    act(() => void store.dispatch(battleStarted(next())))
    await waitFor(() => expect(isSteering()).toBe(true))
    await aWhile()
    expect(sounds.count('mateTakes')).toBe(1)
    vi.restoreAllMocks()
  })

  it('stays away for the rest of a fight in which it was sent away', async () => {
    const { orders } = await withHabit()
    await click('stance-balanced')
    await waitFor(() => expect(orders().length).toBeGreaterThan(0))
    await key('Escape')
    await waitFor(() => expect(isLive()).toBe(true))
    const played = orders().length
    await aWhile()
    expect(orders()).toHaveLength(played)
  })

  it('never does so against a boss', async () => {
    const { store } = await withHabit()
    act(() => void store.dispatch(battleStarted(next({ boss: { name: 'Tollgrim', rule: '', phase: 1, notice: '', gauge: null, omen: null, sleeper: null } }))))
    await aWhile()
    expect(isSteering()).toBe(false)
  })
})
