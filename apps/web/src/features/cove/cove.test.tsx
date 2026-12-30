import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import type { CoveView, PlayerView } from '@hollowtide/contracts'
import { App } from '../../app/App'
import { createStore } from '../../app/store'
import { Steering } from '../../input/Steering'
import { companion, cove, creature, mockApi, player, signedInHandlers, species } from '../../test/fixtures'
import { useHushed, useIsAside } from '../guide/hush'
import CovePage from './CovePage'
import { LANDMARKS, SPOTS } from './coveMap'
import type { CoveState } from './scene/stage'
import type { Target } from './targets'
import { COMPANY, WAKING } from './words'

// The page with a stage that arrives everywhere at once
const scene = vi.hoisted(() => ({ stage: null as unknown, failed: false, retry: () => {}, events: null as unknown }))
vi.mock('./scene/useCoveStage', () => ({
  useCoveStage: (_: unknown, events: unknown) => Object.assign(scene, { events }),
  useCoveTime: () => {},
}))

const target = (kind: Target['kind'], id: string, name: string): Target => ({ id: `${kind}:${id}`, kind, name, verb: 'Go to', x: 0, y: 0, stand: [0, 0], reach: 40, boxes: [] })

class StageDouble {
  state: CoveState | null = null
  strangers: Target[] = []
  held = { x: 0, y: 0 }
  walker = { perform: vi.fn((_: string, done?: () => void) => done?.()) }
  attend = vi.fn()
  react = vi.fn()
  cheer = vi.fn()
  hold = vi.fn()
  toy = vi.fn()
  part = vi.fn()
  sleep = vi.fn()
  rise = vi.fn()
  put = vi.fn()
  frame = vi.fn()
  cover = vi.fn()
  invite = vi.fn(async () => {})
  set = (state: CoveState) => { this.state = state }
  strand = async (options: readonly { id: number; name: string }[]) => { this.strangers = options.map(({ id, name }) => target('stranger', `stranger:${id}`, name)) }
  mannerOf = () => 'shy'
  listed = () => [
    ...this.state!.landmarks.map(({ id, name }) => target('landmark', id, name)), ...this.state!.spots.map(({ id, name }) => target('spot', id, name)), ...this.strangers,
    target('familiar', 'c1', 'Testkin'), target('sign', 'grove', 'A sign'), target('shelf', 'shelf', 'Your shelf'), target('stall', 'stall', 'The stall'), target('toy', 'cat', 'A cat'),
  ]
  goTo = (id: string, arrived: (target: Target) => void) => arrived(this.listed().find((one) => one.id === id)!)
}

let stage: StageDouble
beforeEach(() => {
  stage = new StageDouble()
  Object.assign(scene, { stage, failed: false, retry: vi.fn() })
})

function open(handlers: Parameters<typeof mockApi>[0] = {}) {
  const calls = mockApi({ ...signedInHandlers, ...handlers })
  const router = createMemoryRouter([{ path: '/cove', element: <><CovePage /><Steering /></> }, { path: '*', element: <p>Elsewhere</p> }], { initialEntries: ['/cove'] })
  render(<App store={createStore()} router={router} />)
  return { calls, router }
}
async function go(id: string) {
  fireEvent.click(await screen.findByTestId('cove-places'))
  await act(async () => fireEvent.click(screen.getByTestId(`cove-go-${id}`)))
}
const with_ = (patch: Partial<CoveView>) => ({ 'GET cove': () => ({ body: { ...cove, ...patch } }) })
const told = async (text: string) => waitFor(() => expect(screen.getByTestId('cove-story').textContent).toContain(text))

it('knows a place for every spot and landmark', () => {
  for (const id of ['boat', 'bell', 'prints', 'bottle']) expect(LANDMARKS[id]).toBeDefined()
  expect(SPOTS.rockpool).toBeDefined()
})

it('searches a spot, and tells what was in it', async () => {
  const searched = { ...cove, spots: [{ ...cove.spots[0]!, searched: true }] }
  const { calls } = open({ 'POST cove/spots/rockpool': () => ({ body: { cove: searched, text: 'The rock swims away.', balances: { mint: 2 }, find: null } }) })
  await go('spot:rockpool')
  await told('The rock swims away.')
  expect(stage.walker.perform).toHaveBeenCalledWith('search', expect.any(Function))
  expect(calls.filter(({ key }) => key === 'POST cove/spots/rockpool')).toHaveLength(1)
  await waitFor(() => expect(stage.state!.spots[0]!.searched).toBe(true))

  fireEvent.keyDown(document.body, { key: 'Enter' })
  await waitFor(() => expect(screen.queryByTestId('cove-story-close')).toBeNull())
})

it('tells the stage how much a text hides, and when it is gone', async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return { top: this.className === 'cove-story' ? window.innerHeight - 260 : 0 } as DOMRect
  })
  open({ 'POST cove/spots/rockpool': () => ({ body: { cove, text: 'A boot.', balances: {}, find: null } }) })
  await go('spot:rockpool')
  await told('A boot.')
  expect(stage.cover).toHaveBeenLastCalledWith(260)
  fireEvent.click(screen.getByTestId('cove-story-close'))
  expect(stage.cover).toHaveBeenLastCalledWith(0)
  vi.restoreAllMocks()
})

it('says so if a place has been searched today', async () => {
  open({ 'POST cove/spots/rockpool': () => ({ status: 409, body: { error: { code: 'already_searched', message: 'Nothing new until tomorrow.' } } }) })
  await go('spot:rockpool')
  await told('Nothing new until tomorrow.')
})

it('takes two quick taps for one', async () => {
  let finish = () => {}
  stage.walker.perform = vi.fn((_: string, done?: () => void) => { finish = done! })
  const { calls } = open({ 'POST cove/spots/rockpool': () => ({ body: { cove, text: 'A boot.', balances: {}, find: null } }) })
  await go('spot:rockpool')
  await go('spot:rockpool')
  await act(async () => finish())
  await told('A boot.')
  expect(calls.filter(({ key }) => key === 'POST cove/spots/rockpool')).toHaveLength(1)
})

it('holds up a mission find, then puts it on the shelf', async () => {
  const find = { id: 'mudBell', name: 'A small bell', text: 'It has stopped ringing, for now.' }
  open({ 'POST cove/spots/rockpool': () => ({ body: { cove: { ...cove, finds: [find] }, text: find.text, balances: {}, find } }) })
  await go('spot:rockpool')
  expect(await screen.findByRole('heading', { name: 'A small bell' })).toBeTruthy()
  expect(stage.hold).toHaveBeenCalledWith('mudBell')
  fireEvent.click(screen.getByTestId('cove-find-keep'))
  expect(stage.state!.finds).toEqual(['mudBell'])
  await go('shelf:shelf')
  expect((await screen.findByTestId('cove-shelf')).textContent).toContain('It has stopped ringing')
})

it('cares for a Familiar and lets it answer', async () => {
  const { calls } = open({ 'POST roster/c1/care': () => ({ body: { companion, balances: player.balances, act: 'pet', outcome: 'loved', text: 'It leans in.', gained: 4, wish: true, learned: [], rankUp: null } }) })
  await go('familiar:c1')
  expect(stage.attend).toHaveBeenCalledWith('c1')
  expect((await screen.findAllByAltText('It wishes for this'))[0]!.closest('button')!.dataset.testid).toBe('care-pet')
  fireEvent.click(screen.getByTestId('care-pet'))
  await waitFor(() => expect(screen.getByTestId('cove-bubble').textContent).toContain('It leans in.+4'))
  expect(stage.react).toHaveBeenCalledWith('c1', ['petted', 'loved'])
  expect(calls.find(({ key }) => key === 'POST roster/c1/care')!.body).toEqual({ act: 'pet' })
  expect(screen.getByTestId('care-page').getAttribute('href')).toBe('/collection/c1?page=bond')
})

it('offers only the food that is in the satchel', async () => {
  const { calls } = open({ 'POST roster/c1/care': () => ({ body: { companion, balances: player.balances, act: 'feed', outcome: 'liked', text: 'Crunch.', gained: 2, wish: false, learned: [], rankUp: null } }) })
  await go('familiar:c1')
  fireEvent.click(await screen.findByTestId('care-feed'))
  expect(screen.getByTestId('bag-plum')).toBeTruthy()
  expect(screen.queryByTestId('bag-nut')).toBeNull()
  fireEvent.click(screen.getByTestId('bag-plum'))
  await waitFor(() => expect(calls.find(({ key }) => key === 'POST roster/c1/care')?.body).toEqual({ act: 'feed', item: 'plum' }))
})

it('reads out a sign, with what opens the corner', async () => {
  open()
  await go('sign:grove')
  await told('Finish Drybell Cay')
})

it('swaps one treat for another on market day', async () => {
  const { calls } = open({ ...with_({ tide: { id: 'marketDay', name: 'Market Day', text: 'Oddment is here.', endsAt: '2030-01-02T00:00:00.000Z', favours: [] }, swapsLeft: 2 }), 'POST cove/swaps': () => ({ body: { cove, balances: player.balances } }) })
  await go('stall:stall')
  const stall = await screen.findByTestId('cove-stall')
  const [give] = [stall.querySelectorAll<HTMLButtonElement>('.cove-tray .slot:not([disabled])')[0]!]
  fireEvent.click(give)
  fireEvent.click(stall.querySelectorAll<HTMLButtonElement>('.cove-tray')[1]!.querySelectorAll('button')[0]!)
  fireEvent.click(screen.getByTestId('cove-swap'))
  await waitFor(() => expect(calls.find(({ key }) => key === 'POST cove/swaps')?.body).toEqual({ give: 'plum', take: 'kelp' }))
})

it('folds the sign of the tide before it leaves the Cove', async () => {
  const { router } = open(with_({ tide: { id: 'fogBell', name: 'Fog Bell', text: 'Fog to the ankles.', endsAt: '2030-01-02T00:00:00.000Z', favours: ['talk'] } }))
  fireEvent.click(await screen.findByTestId('cove-tide'))
  expect(screen.getByText('Fog to the ankles.')).toBeTruthy()
  fireEvent.keyDown(document.body, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByText('Fog to the ankles.')).toBeNull())
  expect(router.state.location.pathname).toBe('/cove')
})

it('offers another try if the place cannot be fetched', async () => {
  let broken = true
  open({ 'GET cove': () => (broken ? { status: 500, body: { error: { code: 'x', message: 'The sea is out.' } } } : { body: cove }) })
  const retry = await screen.findByRole('button', { name: /again/i })
  broken = false
  fireEvent.click(retry)
  expect(await screen.findByTestId('cove-places')).toBeTruthy()
})

it('offers another try if the pictures do not come', async () => {
  Object.assign(scene, { stage: null, failed: true })
  open()
  fireEvent.click(await screen.findByRole('button', { name: /again/i }))
  expect(scene.retry).toHaveBeenCalled()
})

const journeyAt = (id: string, progress: number): PlayerView['journey'] => ({
  step: { id, at: 1, of: 9, title: 'Ashore', task: 'Look around', tip: '', to: '/cove', progress, target: 3 }, open: id === 'ashore' ? ['cove'] : ['cove', 'starter'],
})

it('leads through the first morning, from the boat to a friend', async () => {
  const seen: string[] = []
  let chosen = false
  const newcomer = (): PlayerView => ({ ...player, needsStarter: !chosen, journey: journeyAt(seen.length < 3 ? 'ashore' : 'partner', seen.length) })
  const options = [1, 2, 3].map((id) => ({ ...species, id, name: `Kin ${id}` }))
  const { calls } = open({
    'GET player': () => ({ body: newcomer() }),
    'GET cove': () => ({ body: { ...cove, crew: chosen ? [creature] : [] } }),
    'POST guide/landmarks': (body) => {
      const { landmarkId } = body as { landmarkId: string }
      seen.push(landmarkId)
      return { body: { text: `You look at the ${landmarkId}.`, journey: newcomer().journey } }
    },
    'GET starter': () => ({ body: { options } }),
    'POST starter': () => { chosen = true; return { body: { creature, player: newcomer() } } },
  })
  await told(WAKING.slice(0, 30))
  expect(stage.sleep).toHaveBeenCalled()
  expect(calls.some(({ key }) => key === 'GET starter')).toBe(false)
  fireEvent.click(screen.getByTestId('cove-story-close'))
  expect(stage.rise).toHaveBeenCalled()

  for (const id of ['boat', 'bottle', 'bell']) {
    await go(`landmark:${id}`)
    await told(`You look at the ${id}.`)
    if (id !== 'bell') fireEvent.click(screen.getByTestId('cove-story-close'))
  }
  // The last landmark is read before anybody sneezes
  await waitFor(() => expect(stage.strangers).toHaveLength(3))
  await told('You look at the bell.')
  fireEvent.click(screen.getByTestId('cove-story-close'))
  await told(COMPANY.slice(0, 20))
  fireEvent.click(screen.getByTestId('cove-story-close'))

  await go('stranger:stranger:2')
  const card = await screen.findByTestId('cove-stranger')
  expect(card.textContent).toContain('Kin 2')
  expect(card.textContent).toContain('It thinks that you cannot see it.')
  fireEvent.click(screen.getByTestId('cove-stranger-close'))
  expect(screen.queryByTestId('cove-stranger')).toBeNull()

  await go('stranger:stranger:2')
  fireEvent.click(await screen.findByTestId('cove-choose'))
  await told('that is that')
  expect(calls.find(({ key }) => key === 'POST starter')!.body).toEqual({ speciesId: 2 })
  expect(stage.part).toHaveBeenCalledWith('stranger:2')
})

it('keeps the guide quiet until the three have arrived', async () => {
  let arrive: (() => void) | null = null
  stage.strand = () => new Promise<void>((done) => { arrive = done })
  function Guide() { return <p data-testid="guide">{useHushed() ? 'quiet' : 'speaks'}</p> }
  mockApi({
    ...signedInHandlers, 'GET player': () => ({ body: { ...player, needsStarter: true, journey: journeyAt('partner', 0) } }),
    'GET cove': () => ({ body: { ...cove, crew: [] } }), 'GET starter': () => ({ body: { options: [species] } }),
  })
  render(<App store={createStore()} router={createMemoryRouter([{ path: '/cove', element: <><CovePage /><Guide /></> }], { initialEntries: ['/cove'] })} />)
  await waitFor(() => expect(arrive).not.toBeNull())
  expect(screen.getByTestId('guide').textContent).toBe('quiet')
  await act(async () => arrive!())
  await told(COMPANY.slice(0, 20))
  expect(screen.getByTestId('guide').textContent).toBe('quiet')
  fireEvent.click(screen.getByTestId('cove-story-close'))
  expect(screen.getByTestId('guide').textContent).toBe('speaks')
})

it('folds the card of the guide while the list is open', async () => {
  function Guide() { return <p data-testid="guide">{useIsAside() ? 'aside' : 'open'}</p> }
  mockApi(signedInHandlers)
  render(<App store={createStore()} router={createMemoryRouter([{ path: '/cove', element: <><CovePage /><Guide /></> }], { initialEntries: ['/cove'] })} />)
  fireEvent.click(await screen.findByTestId('cove-places'))
  expect(screen.getByTestId('guide').textContent).toBe('aside')
  fireEvent.click(screen.getByTestId('cove-places'))
  expect(screen.getByTestId('guide').textContent).toBe('open')
})

it('leaves the arrow keys to the list while it is open', async () => {
  open()
  const button = await screen.findByTestId('cove-places')
  const press = () => {
    stage.held = { x: 0, y: 0 }
    fireEvent.keyDown(document.body, { code: 'ArrowDown' })
    return stage.held.y
  }
  expect(press()).toBe(1)
  fireEvent.click(button)
  expect(press()).toBe(0)
})

it('knows after a reload what was already looked at', async () => {
  const everything = vi.spyOn(stage, 'set')
  open({ 'GET player': () => ({ body: { ...player, needsStarter: true, journey: journeyAt('ashore', 1) } }), 'GET cove': () => ({ body: { ...cove, crew: [], looked: ['boat'] } }), 'GET starter': () => ({ body: { options: [] } }) })
  await screen.findByTestId('cove-places')
  const { landmarks } = everything.mock.lastCall![0]
  expect(landmarks.filter(({ seen }) => seen).map(({ id }) => id)).toEqual(['boat'])
})

it('lists a Familiar that arrives while the list is open', async () => {
  let arrive = () => {}
  const everybody = stage.listed
  stage.listed = () => everybody().filter(({ kind }) => kind !== 'familiar')
  stage.invite.mockImplementation(() => new Promise<void>((done) => { arrive = done }))
  open()
  fireEvent.click(await screen.findByTestId('cove-places'))
  expect(screen.queryByTestId('cove-go-familiar:c1')).toBeNull()
  stage.listed = everybody
  await act(async () => arrive())
  expect(screen.getByTestId('cove-go-familiar:c1')).toBeTruthy()
})
