import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AdventureView, ExpeditionView, IslandNodeView } from '@hollowtide/contracts'
import { creature, makeBattle, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { makeDeep } from '../deep/tests/deepView'
import { changesBetween, snapshotOf } from './changes'
import { node } from './testNodes'

const quiet = { level: null, foes: null }
const nodes = [
  node('pier', { exits: ['wreck', 'gone'], cleared: true }),
  node('wreck', { kind: 'event', exits: ['hut'], ...quiet }),
  node('hut', { kind: 'camp', ...quiet }),
]
const view = (expedition: Partial<ExpeditionView> | null, camps: string[] = []): AdventureView => ({
  islands: [{ id: 'isle', name: 'Test Isle', tagline: 'It is quiet.', levels: [1, 9], travelRule: null, unlocked: true, lockedBy: null, nodes, camps, completed: false }],
  expedition: expedition && {
    id: 'x1', islandId: 'isle', nodeId: 'pier', moves: ['wreck'], choices: [], inBattle: false, wind: null, blocked: [], gauge: null, knack: null,
    team: [{ creatureId: 'c1', name: 'Testkin', sprite: 'cinderkid', element: 'ember', role: 'Combat', level: 2, health: 40 }],
    ...expedition,
  },
})

describe('adventure screen', () => {
  it('sets out from the newest camp with the saved team', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view(null, ['hut']) }),
      'POST adventure/expeditions': () => ({ body: { adventure: view({ nodeId: 'hut', moves: [] }, ['hut']), battle: null, result: null } }),
    })
    renderApp('/adventure')
    expect((await screen.findByTestId('team-hint')).textContent).toContain('room for 2 more')
    fireEvent.click(screen.getByTestId('set-out'))
    expect(await screen.findByTestId('travel-member')).toBeTruthy()
    expect(calls.find(({ key }) => key === 'POST adventure/expeditions')?.body).toEqual({ islandId: 'isle', campId: 'hut', creatureIds: player.loadout })
  })

  it('lets a friend met since then come along on a trip', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: { ...player, loadout: ['c1', 'c2'] } } }),
      'GET player': () => ({ body: { ...player, loadout: ['c1', 'c2'] } }),
      'GET roster/c2': () => ({ body: { ...creature, id: 'c2' } }),
      'GET adventure': () => ({ body: view({}) }),
      'POST adventure/expeditions/x1/join': () => ({
        body: { adventure: view({ team: ['c1', 'c2'].map((creatureId) => ({ creatureId, name: creatureId, sprite: 'cinderkid', element: 'ember', role: 'Combat', level: 2, health: 100 })) }), battle: null, result: null },
      }),
    })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('join-trip'))
    await waitFor(() => expect(screen.getAllByTestId('travel-member')).toHaveLength(2))
    expect(calls.find(({ key }) => key.endsWith('/join'))?.body).toEqual({ creatureId: 'c2' })
    expect(screen.queryByTestId('join-trip')).toBeNull()
  })

  it('shows the odds, then the result of a choice', async () => {
    const choices = [{ id: 'hold', label: 'Climb in', outcomes: [{ chance: 60, hint: 'Find supplies' }, { chance: 40, hint: 'Get hurt' }] }]
    const calls = mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view({ nodeId: 'wreck', moves: [], choices }) }),
      'POST adventure/expeditions/x1/choose': () => ({
        body: { adventure: view({ nodeId: 'wreck', moves: ['hut'] }), battle: null, result: { text: 'Good crates.', balances: { shell: 2 }, find: null, knack: null } },
      }),
    })
    renderApp('/adventure')
    const choice = await screen.findByTestId('choice-hold')
    expect(choice.closest('li')!.textContent).toContain('60% Find supplies')
    fireEvent.click(choice)
    expect((await screen.findByTestId('node-result')).textContent).toContain('Good crates.Shell Charm+2')
    expect(calls.find(({ key }) => key.endsWith('choose'))?.body).toEqual({ choiceId: 'hold' })
  })

  it('only offers travel to places the server allows, and opens the battle it returns', async () => {
    const battle = makeBattle({ mode: 'adventure' })
    mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view({}) }),
      'POST adventure/expeditions/x1/move': () => ({ body: { adventure: view({ inBattle: true, moves: [] }), battle: { battle, events: [] }, result: null } }),
    })
    const { router } = renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('node-hut'))
    expect(screen.getByRole('button', { name: 'The pier, Wild fight, level 5, you are here, cleared before' })).toBeTruthy()
    expect(screen.queryByTestId('node-go')).toBeNull()
    fireEvent.click(screen.getByTestId('node-wreck'))
    fireEvent.click(screen.getByTestId('node-go'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
  })

  it('lets the party wait on the ferry before the first step', async () => {
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: view({ nodeId: null, moves: ['pier'] }) }) })
    renderApp('/adventure')
    expect(await screen.findByTestId('party-marker')).toBeTruthy()
    expect(screen.getByTestId('node-panel').textContent).toContain('The pier')
    expect(screen.getByTestId('node-go')).toBeTruthy()
  })

  it('travels with the G key and shows the way on afterwards', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view({}) }),
      'POST adventure/expeditions/x1/move': () => ({ body: { adventure: view({ nodeId: 'wreck', moves: ['hut'] }), battle: null, result: { text: 'An empty hold.', balances: {}, find: null, knack: null } } }),
    })
    renderApp('/adventure')
    await screen.findByTestId('node-go')
    fireEvent.keyDown(document.body, { key: 'g' })
    expect((await screen.findByTestId('node-result')).textContent).toContain('An empty hold.')
    expect(calls.find(({ key }) => key.endsWith('move'))?.body).toEqual({ nodeId: 'wreck' })
    expect(screen.getByText('Choose your next place on the map.')).toBeTruthy()
  })

  it('offers the open battle where the team stands', async () => {
    mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view({ inBattle: true, moves: [] }) }),
      'GET battles/active': () => ({ body: { battle: makeBattle({ mode: 'adventure' }), events: [] } }),
    })
    renderApp('/adventure')
    expect(await screen.findByTestId('resume-battle')).toBeTruthy()
    expect(screen.getByTestId('battle-first')).toBeTruthy()
    expect((screen.getByTestId('leave') as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows the weather of a place on the map and in its slip', async () => {
    const weather = { id: 'springTide', name: 'Spring Tide', description: 'Tide hits harder.', elements: ['tide', 'spark'] } as const
    const body = view({})
    body.islands[0]!.nodes = nodes.map((each) => (each.id === 'wreck' ? { ...each, weather: { ...weather, elements: [...weather.elements] } } : each))
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body }) })
    renderApp('/adventure')
    fireEvent.click(await screen.findByRole('button', { name: 'The wreck, Discovery, you can go here, Spring Tide' }))
    expect(screen.getByTestId('place-weather').textContent).toContain('Spring TideTide hits harder.')
    fireEvent.click(screen.getByTestId('node-hut'))
    expect(screen.queryByTestId('place-weather')).toBeNull()
  })

  it('explains a refused move and reloads the map', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET adventure': () => ({ body: view({}) }),
      'POST adventure/expeditions/x1/move': () => ({ status: 409, body: { error: { code: 'not_reachable', message: 'You cannot go there from here' } } }),
    })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('node-go'))
    expect(await screen.findByText('You cannot go there from here')).toBeTruthy()
    await waitFor(() => expect(calls.filter(({ key }) => key === 'GET adventure').length).toBeGreaterThan(1))
  })
})

describe('stories', () => {
  const lines = [{ speaker: null, portrait: null, text: 'Sand.' }, { speaker: 'Juno Sable', portrait: 'juno', text: 'Mind the rope.' }]
  const withStory = (cleared: boolean): AdventureView => {
    const body = view(null)
    return { ...body, islands: [{ ...body.islands[0]!, nodes: [node('pier', { cleared, story: lines })] }] }
  }

  it('tells one line at a time', async () => {
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: withStory(false) }) })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('node-pier'))
    expect(screen.getByTestId('story').textContent).toContain('Sand.')
    expect(screen.queryByText('Mind the rope.')).toBeNull()
    fireEvent.click(screen.getByTestId('story-next'))
    expect(screen.getByTestId('story').textContent).toContain('Juno SableMind the rope.')
  })

  it('plays the story of a cleared place again as a scene', async () => {
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: withStory(true) }) })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('node-pier'))
    expect(screen.queryByTestId('story')).toBeNull()
    fireEvent.click(screen.getByTestId('story-open'))
    fireEvent.click(screen.getByTestId('story-next'))
    fireEvent.click(screen.getByTestId('story-end'))
    await waitFor(() => expect(screen.queryByTestId('story-scene')).toBeNull())
  })
})

const windy = (wind: 'east' | 'west'): Partial<ExpeditionView> => ({
  wind, moves: wind === 'east' ? ['wreck'] : [],
  blocked: wind === 'east' ? [] : [{ nodeId: 'wreck', reason: 'The bridge has dropped. It holds in an east wind.' }],
  gauge: { label: 'Heat', value: wind === 'east' ? 20 : 80, max: 100, text: 'Warm underfoot.', danger: wind === 'west' },
})

describe('travel rules', () => {
  const island = (kind: IslandNodeView['kind']) => ({ ...view(null).islands[0]!, nodes: [node('a'), node('b', { kind })] })

  it('words what changed after a move', () => {
    const at = (kind: IslandNodeView['kind'], wind: 'east' | 'west') => snapshotOf(island(kind), view(windy(wind)).expedition)
    const changes = changesBetween(at('unknown', 'east'), at('camp', 'west'))
    expect(changes.windTurned).toBe(true)
    expect(changes.revealed).toEqual(['b'])
    expect(changes.lines).toEqual(['The wind turned west.', 'Heat rose from 20 to 80.', '1 place came into view.', 'The way to 1 place shut.'])
  })

  it('says why a place is shut and offers no way there', async () => {
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: view(windy('west')) }) })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('node-wreck'))
    expect(screen.getByTestId('blocked-reason').textContent).toContain('holds in an east wind')
    expect(screen.queryByTestId('node-go')).toBeNull()
    expect(screen.getByRole('button', { name: /The wreck.*the way is shut/ })).toBeTruthy()
    expect(screen.getByTestId('wind').textContent).toContain('west wind')
    expect(screen.getByTestId('gauge').dataset.danger).toBe('true')
  })
})

describe('sea chart', () => {
  it('offers the islands and says why one is locked', async () => {
    const [isle] = view(null).islands
    const islands = [
      { ...isle!, completed: true },
      { ...isle!, id: 'far', name: 'Far Isle' },
      { ...isle!, id: 'shut', name: 'Shut Isle', unlocked: false, lockedBy: 'Far Isle', nodes: [] },
    ]
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: { islands, expedition: null } }) })
    renderApp('/adventure')
    fireEvent.click(await screen.findByTestId('island-shut'))
    expect(screen.getByTestId('locked-by').textContent).toContain('Finish Far Isle')
    expect(screen.queryByTestId('go-ashore')).toBeNull()
    fireEvent.click(screen.getByTestId('island-far'))
    fireEvent.click(screen.getByTestId('go-ashore'))
    expect(await screen.findByTestId('set-out')).toBeTruthy()
  })

  it('shows who sleeps under a finished island, and the way down', async () => {
    const islands = view(null).islands.map((isle) => ({ ...isle, id: 'drybell', completed: true }))
    const deep = { ...signedInHandlers, 'GET deep': () => ({ body: makeDeep() }) }
    mockApi({ ...deep, 'GET adventure': () => ({ body: { islands, expedition: null } }) })
    renderApp('/adventure?island=chart')
    const door = await screen.findByTestId('below')
    expect(door.textContent).toContain('Harrowhull')
    expect(door.getAttribute('href')).toBe('/deep/harrowhull')
  })

  it('chooses by number and never goes ashore on a locked island', async () => {
    const [isle] = view(null).islands
    const islands = [isle!, { ...isle!, id: 'shut', name: 'Shut Isle', unlocked: false, lockedBy: 'Test Isle', nodes: [] }]
    mockApi({ ...signedInHandlers, 'GET adventure': () => ({ body: { islands, expedition: null } }) })
    renderApp('/adventure?island=chart')
    await screen.findByTestId('island-shut')
    fireEvent.keyDown(document.body, { key: '2' })
    await waitFor(() => expect(screen.getByTestId('island-shut').getAttribute('aria-pressed')).toBe('true'))
    fireEvent.keyDown(document.body, { key: 'g' })
    expect(screen.queryByTestId('set-out')).toBeNull()
    fireEvent.keyDown(document.body, { key: '1' })
    await waitFor(() => expect(screen.getByTestId('go-ashore')).toBeTruthy())
    fireEvent.keyDown(document.body, { key: 'g' })
    expect(await screen.findByTestId('set-out')).toBeTruthy()
  })
})
