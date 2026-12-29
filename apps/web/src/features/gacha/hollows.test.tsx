import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { AlmanacEntry, CallResult, EncounterView, GachaState, PlayerView } from '@hollowtide/contracts'
import { creature, learner, mockApi, player, signedInHandlers, species } from '../../test/fixtures'
import { baited, makeAnswer, makeCall, makeDuplicate, makeGlade, makeGuest, makeOdds, makePlaces, makeShadows } from '../../test/guests'
import { renderApp } from '../../test/renderApp'
import { markOffer, markSeen } from './show/memory'

type Reply = { status?: number; body?: unknown }
let current: GachaState
let replies: Partial<Record<'place' | 'lens' | 'shadow' | 'look' | 'call' | 'approach' | 'offer', (body: unknown) => Reply>>
let entries: AlmanacEntry[]

const at = (place: GachaState['place'], patch: Partial<GachaState> = {}, places = makePlaces()) => makeGlade(patch.encounter ?? null, { place, places, ...patch })
const no = (code: string, message: string): Reply => ({ status: 409, body: { error: { code, message } } })
// The server remembers what it has answered
const nowAt = (state: GachaState) => () => { current = state; return { body: state } }

function open(state: GachaState, path = '/encounter', who: PlayerView = player) {
  current = state
  if (state.encounter) markSeen(state.encounter)
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }),
    'GET player': () => ({ body: who }),
    'GET gacha': () => ({ body: current }),
    'GET gacha/odds': () => ({ body: makeOdds() }),
    'GET almanac': () => ({ body: { entries, befriended: 3, milestones: [], met: 4, total: 116 } }),
    'POST gacha/draw': () => ({ body: current }),
    ...Object.fromEntries(Object.entries(replies).map(([name, reply]) => [`POST gacha/${name}`, reply])),
  })
  renderApp(path)
  return { posts: (name: string) => calls.filter(({ key }) => key === `POST gacha/${name}`).map(({ body }) => body) }
}
const press = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const key = (name: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key: name })
const rested = () => waitFor(() => expect(document.querySelector('.glade-foot')?.getAttribute('data-ready')).toBe('true'), { timeout: 3000 })
const LONG = { timeout: 5000 }

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  markOffer(null)
  replies = {}
  entries = []
})

describe('the chart of the three hollows', () => {
  const look = async (state = at('glade')) => {
    const all = open(state)
    fireEvent.click(await screen.findByTestId('open-travel'))
    return { ...all, card: () => screen.getByTestId('place-card') }
  }

  it('says who is at home, how rare, what is special, and what can still be found', async () => {
    const { card } = await look()
    press('pin-stair')
    for (const words of ['The Sunken Stair', 'Under Lanternmire', 'tide', 'frost', 'gloom', 'Two rise together', '3 of 32', '4%', '0.8%', 'Something still lies here']) expect(card().textContent).toContain(words)
    press('pin-glade')
    expect(screen.getByTestId('you-are-here')).toBeTruthy()
  })

  it('keeps those who were never met a secret', async () => {
    const { card } = await look(at('glade', {}, makePlaces({ stair: { kinds: { all: 16, befriended: 1, onlyHere: [{ species: { ...species, name: 'Floeling' }, befriended: true }, { species: null, befriended: false }] }, passing: { species: null, endsAt: '2099-01-01T00:00:00Z' } } })))
    press('pin-stair')
    expect(within(card()).getByAltText('Floeling, in your crew')).toBeTruthy()
    expect(within(card()).getByText('Somebody you have never met', { selector: '.sr-only' })).toBeTruthy()
    expect(screen.getByTestId('passing').textContent).toContain('Somebody you have never met is passing through')
  })

  it('names what opens a closed one, and has no way there', async () => {
    await look(at('glade', {}, makePlaces({ orrery: { open: false, opensWith: 'Finish Kiln Atoll', look: false, passing: null } })))
    press('pin-orrery')
    expect(screen.getByTestId('place-shut').textContent).toContain('Finish Kiln Atoll')
    expect(screen.queryByTestId('sail')).toBeNull()
  })

  it('sails once, however often the button is pressed, and tells the arrival', async () => {
    const arrival = [{ speaker: null, portrait: null, text: 'A stair goes down.' }, { speaker: 'Nettie Sallow', portrait: 'nettie', text: 'Those are not mine, love.' }]
    replies.place = nowAt(at('stair', {}, makePlaces({ stair: { arrival } })))
    const { posts } = await look()
    press('pin-stair')
    const sail = screen.getByTestId('sail')
    act(() => { sail.click(); sail.click() })
    expect(screen.getByTestId('crossing').textContent).toContain('The Sunken Stair')
    const told = await screen.findByTestId('arrival', undefined, LONG)
    expect(told.textContent).toContain('A stair goes down.')
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('story-next')))
    expect(screen.queryByTestId('draw-next')).toBeNull()
    press('story-next')
    press('story-end')
    expect(await screen.findByTestId('draw-next')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The Sunken Stair')
    expect(posts('place')).toEqual([{ place: 'stair' }])
  })

  it('does not leave a guest standing, and shows the way back to it', async () => {
    const { posts } = await look(at('glade', { encounter: makeGuest(3, { meeting: 'crew' }) }))
    press('pin-stair')
    expect(screen.getByTestId('place-held').textContent).toContain('Testkin 3 came all this way to see you')
    press('stay-here')
    expect(screen.queryByTestId('travel-chart')).toBeNull()
    expect(screen.getByTestId('bait-reed')).toBeTruthy()
    expect(posts('place')).toEqual([])
  })

  it('says why the boat turned back', async () => {
    replies.place = () => no('guest_waits', 'Somebody is waiting for you here')
    await look()
    press('pin-stair')
    press('sail')
    expect((await screen.findByRole('alert', undefined, LONG)).textContent).toContain('Somebody is waiting for you here')
  })

  it('can be reached from an island, and forgets the way afterwards', async () => {
    replies.place = nowAt(at('stair'))
    const { posts } = open(at('glade'), '/encounter?place=stair')
    expect(await screen.findByTestId('crossing')).toBeTruthy()
    await waitFor(() => expect(screen.queryByTestId('crossing')).toBeNull(), LONG)
    expect(posts('place')).toEqual([{ place: 'stair' }])
  })

  it('opens at the closed one when an island led there', async () => {
    open(at('glade', {}, makePlaces({ orrery: { open: false, opensWith: 'Finish Kiln Atoll' } })), '/encounter?place=orrery')
    expect((await screen.findByTestId('place-shut')).textContent).toContain('Finish Kiln Atoll')
  })
})

it('tells the first hollow once, before the first search', async () => {
  const state = at('glade', {}, makePlaces({ glade: { arrival: [{ speaker: null, portrait: null, text: 'Reeds higher than your head.' }] } }))
  open(state)
  expect((await screen.findByTestId('arrival')).textContent).toContain('Reeds higher')
  press('story-end')
  expect(await screen.findByTestId('draw-next')).toBeTruthy()
  expect(sessionStorage.getItem('hollow.told')).toBe('glade')
})

describe('two shadows', () => {
  const pair = () => at('stair', { shadows: makeShadows() })

  it('offer themselves and nothing else', async () => {
    open(pair())
    const panel = await screen.findByTestId('shadow-panel')
    for (const words of ['both uncommon', 'frost', 'New kind', 'Something says after you.', 'gloom', 'In your crew']) expect(panel.textContent).toContain(words)
    for (const other of ['draw-next', 'open-mate', 'notice', 'lure-reed']) expect(screen.queryByTestId(other)).toBeNull()
  })

  it('send up the one who was called, asked for once', async () => {
    replies.shadow = nowAt(at('stair', { encounter: makeGuest(3, { place: 'stair' }) }))
    const { posts } = open(pair())
    await screen.findByTestId('shadow-1')
    await rested()
    key('2')
    key('2')
    key('1')
    fireEvent.click(await screen.findByTestId('skip-search', undefined, LONG))
    expect((await screen.findByTestId('encounter-card', undefined, LONG)).textContent).toContain('Testkin 3')
    expect(posts('shadow')).toEqual([{ index: 1 }])
  })

  it('stay when the answer got lost, and can be called again', async () => {
    replies.shadow = () => ({ status: 500, body: { error: { code: 'x', message: 'The water is restless' } } })
    const { posts } = open(pair())
    await screen.findByTestId('shadow-0')
    await rested()
    press('shadow-0')
    expect((await screen.findByRole('alert')).textContent).toContain('The water is restless')
    await rested()
    press('shadow-0')
    await waitFor(() => expect(posts('shadow')).toHaveLength(2))
  })

  it('are found at the end of a search', async () => {
    open(at('stair'))
    const search = await screen.findByTestId('draw-next')
    current = pair()
    fireEvent.click(search)
    expect(await screen.findByTestId('shadow-panel', undefined, LONG)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('the lens', () => {
  it('points at one element, and says what that changes', async () => {
    replies.lens = nowAt(at('orrery', {}, makePlaces({ orrery: { lens: 'spark' } })))
    const { posts } = open(at('orrery'))
    expect((await screen.findByTestId('lens')).textContent).toContain('Pointed at nothing')
    press('lens-spark')
    await waitFor(() => expect(screen.getByTestId('lens').textContent).toContain('spark comes 2.5 times as often'))
    expect(posts('lens')).toEqual([{ element: 'spark' }])
    press('lens-odds')
    expect(screen.getByTestId('odds-sheet')).toBeTruthy()
  })
  it('is only there where there is one', async () => {
    open(at('glade'))
    await screen.findByTestId('draw-next')
    expect(screen.queryByTestId('lens')).toBeNull()
  })
})

it('shows the attempt that patience adds, but only where it does', async () => {
  open(at('glade', { encounter: makeGuest(3, { meeting: 'crew' }) }))
  expect((await screen.findByTestId('tries')).textContent).toContain('one from patience')
})

describe('the first mate', () => {
  const joined = (state: GachaState, patch: Partial<CallResult> = {}) => makeCall('joined', state, { offers: [{ charm: 'reed', chance: 40, accepted: true }], spent: { draw: 1, reed: 1 }, duplicate: makeDuplicate({ starGained: true }), ...patch })
  const plan = async (state = at('glade'), who?: PlayerView) => {
    const all = open(state, '/encounter', who)
    fireEvent.click(await screen.findByTestId('open-mate'))
    return all
  }

  it('is not offered before the feature is open', async () => {
    open(at('glade'), '/encounter', { ...player, journey: { ...player.journey, open: player.journey.open.filter((feature) => feature !== 'calling') } })
    await screen.findByTestId('draw-next')
    expect(screen.queryByTestId('open-mate')).toBeNull()
  })

  it('says beforehand what it can cost, how good its hands are, and what always stops it', async () => {
    entries = [{ species: { ...species, id: 77, name: 'Hopeful' }, places: ['glade'] } as AlmanacEntry]
    await plan()
    const sheet = await screen.findByTestId('plan-sheet')
    expect(sheet.textContent).toContain('good on every ring, never Perfect')
    expect(screen.getByTestId('plan-always').textContent).toContain('new kind')
    expect(screen.getByTestId('plan-cost').textContent).toContain('4 searches and 8 charms')
    fireEvent.change(screen.getByTestId('plan-searches'), { target: { value: '2' } })
    expect(screen.getByTestId('plan-cost').textContent).toContain('2 searches and 4 charms')
    press('plan-bait-reed')
    press('plan-bait-shell')
    expect(screen.getByTestId<HTMLButtonElement>('plan-start').disabled).toBe(true)
    await waitFor(() => expect(within(sheet).getByRole('option', { name: /Hopeful/ })).toBeTruthy())
  })

  it('keeps a log, counts what it spends, and ends at the limit', async () => {
    replies.call = () => ({ body: joined(current) })
    const { posts } = await plan()
    fireEvent.change(screen.getByTestId('plan-searches'), { target: { value: '2' } })
    press('plan-start')
    const panel = await screen.findByTestId('run-panel')
    expect(screen.queryByTestId('draw-next')).toBeNull()
    await waitFor(() => expect(screen.getByTestId('run-word').textContent).toContain('all 2 searches'), LONG)
    expect(within(panel).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByTestId('run-log').textContent).toContain('said yes: a star, 2 echoes')
    expect(screen.getByTestId('run-bait').textContent).toBe('2 of 20')
    expect(posts('call')).toHaveLength(2)
    press('run-done')
    expect(await screen.findByTestId('draw-next')).toBeTruthy()
  })

  it('leaves somebody new to the player, in the scene as ever', async () => {
    const guest: EncounterView = makeGuest(3)
    replies.call = () => { current = at('glade', { encounter: guest }); return { body: makeCall('waits', current, { stop: { why: 'fresh', text: 'I would rather you did this yourself' } }) } }
    await plan()
    press('plan-start')
    fireEvent.click(await screen.findByTestId('skip-search', undefined, LONG))
    expect((await screen.findByTestId('encounter-card', undefined, LONG)).textContent).toContain('Testkin 3')
    await waitFor(() => expect(screen.getByTestId('run-word').textContent).toBe('I would rather you did this yourself.'))
    expect(screen.queryByTestId('bait-reed')).toBeNull()
    expect(screen.queryByTestId('run-again')).toBeNull()
    press('run-done')
    expect(screen.getByTestId('bait-reed')).toBeTruthy()
    expect(screen.queryByTestId('run-panel')).toBeNull()
  })
})

describe('what a duplicate gives', () => {
  async function hear(patch: Partial<ReturnType<typeof makeDuplicate>>, guest = makeGuest(3, { meeting: 'crew' })) {
    replies.offer = () => ({ body: makeAnswer(true, at('glade'), { creature, duplicate: makeDuplicate(patch) }) })
    // Moon bait needs no ring
    replies.approach = nowAt(at('glade', { encounter: baited(guest, 'moon') }))
    open(at('glade', { encounter: guest, balances: { ...player.balances, moon: 1 } }))
    fireEvent.click(await screen.findByTestId('bait-moon'))
    const skip = await screen.findByTestId('skip-answer', undefined, LONG).catch(() => null)
    if (skip) fireEvent.click(skip)
    return screen.findByTestId('throw-result', undefined, LONG)
  }
  const gifts = [{ rank: 1 as const, name: 'Familiar Face', text: 'Rings glow wider', at: 2, reached: true }, { rank: 2 as const, name: 'Old Tricks', text: 'Less dust', at: 5, reached: false }]

  it('rings echoes into the crest and says how far the next name is', async () => {
    const plate = await hear({ starGained: true, echoes: 2, mastery: { family: 4, rank: 1, name: 'Familiar Face', echoes: 4, earned: 4, next: 5, gifts, sources: [] } })
    expect(within(plate).getByTestId('family-crest').textContent).toMatch(/2 echoes ring into the crest of Testkin 3's family\. 1\s?more to Old Tricks/)
  })
  it('names the new rank and its gift, and what a better grown one taught', async () => {
    const plate = await hear({ shards: 6, rankUp: gifts[0]!, learned: { from: 12, to: 24 }, mastery: { family: 4, rank: 1, name: 'Familiar Face', echoes: 2, earned: 2, next: 5, gifts, sources: [] } }, makeGuest(3, { meeting: 'crew', grown: { level: 24 } }))
    expect(within(plate).getByTestId('rank-up').textContent).toBe('Familiar Face Rings glow wider.')
    expect(within(plate).getByTestId('learned').textContent).toContain('Level 12 to 24')
    expect(within(plate).getByTestId('came-grown').textContent).toBe('Came grown')
  })
})

it('puts a seal on somebody who came grown', async () => {
  open(at('glade', { encounter: makeGuest(5, { grown: { level: 30 } }) }))
  expect((await screen.findByTestId('grown-seal')).textContent).toBe('Came grown, level 30')
})

describe('the book', () => {
  it('has a page for every hollow', async () => {
    open(at('orrery', {}, makePlaces({ orrery: { lens: 'gale' } })))
    fireEvent.click(await screen.findByTestId('open-odds'))
    const sheet = await screen.findByTestId('odds-sheet')
    await waitFor(() => expect(screen.getByTestId('odds-grown').textContent).toContain('0.8%'))
    expect(sheet.textContent).toContain('gale comes 2.5 times as often for as long as you point at it')
    expect(sheet.textContent).not.toContain('Two Shadows')
    press('odds-stair')
    expect(sheet.textContent).toContain('brings a second one of the same tier')
    expect(sheet.textContent).toContain('New faces')
  })
  it('names family and first mate among what decides', async () => {
    open(at('glade'))
    fireEvent.click(await screen.findByTestId('open-odds'))
    fireEvent.click(screen.getByRole('tab', { name: 'Who stays' }))
    await waitFor(() => expect(screen.getByTestId('odds-sheet').textContent).toContain('the chance is 15% higher, and 5% more for each affinity rank'))
  })
})

it('keeps a page for somebody new free of all this', async () => {
  open(at('glade', { standing: { kinds: 1, tier: 5, next: { tier: 6, at: 6 }, newcomer: 2 } }), '/encounter', learner(['cove', 'adventure', 'encounter']))
  await screen.findByTestId('draw-next')
  for (const later of ['open-travel', 'open-mate', 'lens', 'pity-count']) expect(screen.queryByTestId(later)).toBeNull()
})

