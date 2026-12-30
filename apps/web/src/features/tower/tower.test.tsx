import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TowerRunView, TowerView } from '@hollowtide/contracts'
import { makeBattle, mockApi, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { storeysOf } from './floors'
import { lanternOf, lookOf, tintOf } from './look'
import { counted } from '../../lib/counted'

const run = (patch: Partial<TowerRunView> = {}): TowerRunView => ({
  id: 'r1', floor: 4, rounds: 12, inBattle: false, boons: [], offers: [], picksLeft: 0,
  team: [{ creatureId: 'c1', name: 'Testkin', sprite: 'cinderkid', element: 'ember', role: 'Combat', level: 12, health: 80 }],
  next: { floor: 4, kind: 'normal', theme: { name: 'All Teeth', text: 'Hits hard' }, level: 8, foes: { count: 3, elements: ['tide'] }, bossRule: null, firstReward: null },
  ...patch,
})
const tower = (patch: Partial<TowerView> = {}): TowerView => ({
  season: { id: 's1', endsAt: '2030-01-01T00:00:00.000Z' }, best: 7, seasonBest: 3, checkpoints: [1, 5], eliteEvery: 5, bossEvery: 10, doors: [1, 5].map((floor) => ({ ...run().next, floor })),
  milestones: [{ floor: 10, reward: { moon: 1 }, reached: false }, { floor: 50, reward: { moon: 2 }, reached: false }], run: null, ...patch,
})
const offers = [{ id: 'stove', name: 'Pocket Stove', description: 'Recover 6% more HP after every floor', count: 0 }]

describe('spire floors', () => {
  it('draws up to the next milestone and names the next elite and boss', () => {
    const storeys = storeysOf(tower(), 4)
    expect(storeys[0]!.floor).toBe(14)
    expect(storeys.find(({ note }) => note === 'Next elite')?.floor).toBe(5)
    expect(storeys.find(({ note }) => note === 'Next boss')?.floor).toBe(10)
    expect(storeys.find(({ here }) => here)?.floor).toBe(4)
  })

  it('furnishes every floor the same way each visit, unlike its neighbours', () => {
    const rooms = (current: number) => new Map(storeysOf(tower(), current).map((storey) => [storey.floor, lookOf(storey).room]))
    const [first, later] = [rooms(4), rooms(60)]
    for (const [floor, room] of first) expect(later.get(floor)).toBe(room)
    for (const [floor, room] of later) expect(later.get(floor + 1)).not.toBe(room)
  })

  it('lights beaten floors and leaves those above dark', () => {
    const lit = storeysOf(tower(), 5).filter((storey) => lookOf(storey).lit).map(({ floor }) => floor)
    expect(lit).toEqual([4, 3, 2, 1])
    expect(lookOf(storeysOf(tower(), 4).find(({ here }) => here)!).lit).toBe(true)
  })
})

describe('lanterns', () => {
  it('burns amber for a boon nobody has drawn yet', () => {
    expect([lanternOf('stove'), tintOf('stove')]).toEqual(['boon-stove', 'care'])
    expect([lanternOf('teapot'), tintOf('teapot')]).toEqual(['boon-unknown', 'might'])
  })
})

describe('counting', () => {
  it('counts one and many', () => {
    expect([0, 1, 2].map((rounds) => counted(rounds, 'round'))).toEqual(['0 rounds', '1 round', '2 rounds'])
    expect([1, 3].map((foes) => counted(foes, 'enemy', 'enemies'))).toEqual(['1 enemy', '3 enemies'])
  })
})

describe('tower screen', () => {
  it('counts one enemy and one round, and says what wakes the fainted', async () => {
    const base = run()
    mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower({ run: run({ rounds: 1, team: [{ ...base.team[0]!, health: 0 }], next: { ...base.next, foes: { count: 1, elements: ['tide'] } } }) }) }),
    })
    renderApp('/tower')
    expect(await screen.findByText('1 enemy:')).toBeTruthy()
    expect(screen.getByText(/^1 round, /)).toBeTruthy()
    expect(screen.getByText(/A boss floor or Smelling Salts/)).toBeTruthy()
  })

  it('takes a boon before the next climb, then opens the battle', async () => {
    const battle = makeBattle({ mode: 'tower' })
    const calls = mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower({ run: run({ offers, picksLeft: 1 }) }) }),
      'POST tower/runs/r1/boon': () => ({ body: { tower: tower({ run: run({ boons: [{ ...offers[0]!, count: 1 }] }) }), battle: null } }),
      'POST tower/runs/r1/climb': () => ({ body: { tower: tower({ run: run({ inBattle: true }) }), battle: { battle, events: [] } } }),
    })
    const { router } = renderApp('/tower')
    const climb = await screen.findByTestId('climb')
    expect(climb.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByTestId('boon-stove'))
    await waitFor(() => expect(screen.queryByTestId('offers')).toBeNull())
    expect(calls.find(({ key }) => key.endsWith('boon'))?.body).toEqual({ boonId: 'stove' })
    expect(within(screen.getByRole('region', { name: 'Boons held' })).getByText('Pocket Stove')).toBeTruthy()
    fireEvent.click(screen.getByTestId('climb'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
  })

  it('leads back to an open battle instead of failing', async () => {
    mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower({ run: run() }) }),
      'GET battles/active': () => ({ body: { battle: makeBattle({ mode: 'normal' }) } }),
    })
    const { router } = renderApp('/tower')
    fireEvent.click(await screen.findByTestId('battle-first'))
    expect(screen.queryByTestId('climb')).toBeNull()
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
  })

  it('says what leaving costs before it leaves', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower({ run: run() }) }),
      'POST tower/runs/r1/leave': () => ({ body: { tower: tower(), battle: null } }),
    })
    renderApp('/tower')
    fireEvent.click(await screen.findByTestId('leave-climb'))
    expect(screen.getByRole('dialog').textContent).toContain('You keep every reward already paid')
    expect(screen.getByRole('dialog').textContent).toContain('You lose this climb')
    fireEvent.click(screen.getByTestId('leave-climb-confirm'))
    expect(await screen.findByTestId('start-floor-5')).toBeTruthy()
    expect(calls.some(({ key }) => key === 'POST tower/runs/r1/leave')).toBe(true)
  })

  it('notes empty places and keeps your rank in view', async () => {
    const you = { rank: 41, username: 'Marlow', title: null, floor: 3, rounds: 9, sprite: 'cinderkid', you: true }
    mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower() }),
      'GET tower/leaderboard': () => ({ body: { season: tower().season, entries: [{ ...you, rank: 1, username: 'Stranger', sprite: null, you: false }], you } }),
    })
    renderApp('/tower')
    expect((await screen.findByTestId('climbers-hint')).textContent).toContain('room for 2 more')
    fireEvent.click(screen.getByTestId('open-leaderboard'))
    const own = await screen.findByTestId('own-rank')
    expect(own.textContent).toContain('41')
    expect(own.querySelector('img')!.src).toContain('cinderkid')
    // A form nobody here has met stays a shadow
    const [first] = within(screen.getByRole('list', { name: 'Season ranking' })).getAllByRole('listitem')
    expect(first!.querySelector('img')!.src).toContain('shade-0')
  })

  it('cuts the best names into the wall, and yours below them', async () => {
    const entry = (rank: number, you = false) => ({ rank, username: `Climber ${rank}`, title: null, floor: 90 - rank, rounds: 9, sprite: 'cinderkid', you })
    mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower() }),
      'GET tower/leaderboard': () => ({ body: { season: tower().season, entries: Array.from({ length: 20 }, (_, i) => entry(i + 1)), you: entry(41, true) } }),
    })
    renderApp('/tower')
    const names = await screen.findByRole('list', { name: 'Highest climbers' })
    expect(within(names).getAllByRole('listitem').map(({ textContent }) => textContent).slice(-2)).toEqual(['8Climber 882', '41Climber 4149'])
  })

  it('stands the party on the floor you pick, and starts there by key', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower() }),
      'POST tower/runs': () => ({ body: { tower: tower({ run: run() }), battle: null } }),
    })
    renderApp('/tower')
    fireEvent.click(await screen.findByTestId('start-floor-1'))
    expect(screen.getByTestId('floor-1').getAttribute('aria-current')).toBe('step')
    fireEvent.keyDown(document.body, { key: 'g' })
    expect(await screen.findByTestId('next-floor')).toBeTruthy()
    expect(calls.find(({ key }) => key === 'POST tower/runs')?.body).toEqual({ creatureIds: ['c1'], floor: 1 })
  })

  it('takes a lantern by its number', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET tower': () => ({ body: tower({ run: run({ offers: [offers[0]!, { ...offers[0]!, id: 'lungs' }], picksLeft: 1 }) }) }),
      'POST tower/runs/r1/boon': () => ({ body: { tower: tower({ run: run() }), battle: null } }),
    })
    renderApp('/tower')
    await screen.findByTestId('boon-lungs')
    fireEvent.keyDown(document.body, { key: '2' })
    await waitFor(() => expect(calls.find(({ key }) => key.endsWith('boon'))?.body).toEqual({ boonId: 'lungs' }))
  })
})
