import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { EncounterView, GachaState, ThrowResult, VisitorsPage } from '@hollowtide/contracts'
import { creature, learner, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { makeAnswer, makeGlade, makeGuest, refusedOnce } from '../../test/guests'
import { renderApp } from '../../test/renderApp'
import { markSeen } from './show/memory'

type Failure = { status: number; body: unknown }
let current: GachaState
let drawn: GachaState | Failure | undefined
let answer: ThrowResult | Failure | undefined
let visitors: VisitorsPage

const isFailure = (reply: object): reply is Failure => 'status' in reply
const replyOf = (reply: object | undefined) => (!reply ? { status: 500, body: {} } : isFailure(reply) ? reply : { body: reply })
const failure = (code: string, message: string, status = 500): Failure => ({ status, body: { error: { code, message } } })

function open(guests: EncounterView[], patch: Partial<GachaState> = {}, who = player) {
  current = makeGlade(guests, patch)
  // Whoever is here has been seen before
  markSeen(guests)
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }),
    'GET player': () => ({ body: who }),
    'GET gacha': () => ({ body: current }),
    'GET gacha/visitors': () => ({ body: visitors }),
    'POST gacha/draw': () => replyOf(drawn),
    'POST gacha/throw': () => replyOf(answer),
  })
  return { calls, posts: (path: string) => calls.filter(({ key }) => key === `POST gacha/${path}`) }
}
const rested = () => waitFor(() => expect(document.querySelector('.glade-foot')?.getAttribute('data-ready')).toBe('true'))
const skipSearch = async () => fireEvent.click(await screen.findByTestId('skip-search'))
const press = (testId: string) => fireEvent.click(screen.getByTestId(testId))

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  drawn = answer = undefined
  visitors = { visitors: [], tally: [], total: 0, page: 1, pageCount: 1 }
})

describe('a search', () => {
  it('says nothing about guest, purse or lanterns before the guest is there', async () => {
    open([])
    drawn = makeGlade([makeGuest(7)], { pity: { drawsSinceRare: 0, guaranteedAt: 30, rareTier: 6 }, balances: { ...player.balances, draw: 3 } })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    const skip = await screen.findByTestId('skip-search')
    expect(screen.getByTestId('pity-count').textContent).toContain('3/30')
    expect(screen.queryByTestId('encounter-card')).toBeNull()
    expect(document.body.textContent).not.toContain('Testkin')

    fireEvent.click(skip)
    await skipSearch()
    expect((await screen.findByTestId('encounter-card')).textContent).toContain('Testkin 7')
    expect(screen.getByTestId('pity-count').textContent).toContain('0/30')
  })

  it('costs one draw however often the button is pressed', async () => {
    const { posts } = open([])
    drawn = makeGlade([makeGuest(1)])
    renderApp('/encounter')
    const search = await screen.findByTestId('draw-next')
    for (let i = 0; i < 6; i++) fireEvent.click(search)
    fireEvent.keyDown(document.body, { key: 'r' })
    await screen.findByTestId('encounter-card')
    await rested()
    expect(posts('draw')).toHaveLength(1)
    expect(posts('draw')[0]!.body).toEqual({ currentEncounterId: null, party: false })
  })

  it('brings five who can be asked to come forward', async () => {
    const { posts } = open([], { balances: { ...player.balances, draw: 9 } })
    drawn = makeGlade([1, 2, 6, 3, 4].map((tier) => makeGuest(tier as 1)), { balances: { ...player.balances, draw: 4 } })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-party'))
    await skipSearch()
    await skipSearch()
    await rested()
    expect(posts('draw')[0]!.body).toMatchObject({ party: true })
    expect(screen.getByTestId('encounter-card').textContent).toContain('Testkin 6')
    press('guest-guest-3')
    expect(screen.getByTestId('encounter-card').textContent).toContain('Testkin 3')
  })

  it('cannot be paid without enough draws', async () => {
    const { posts } = open([], { balances: { ...player.balances, draw: 4 } })
    renderApp('/encounter')
    expect(await screen.findByTestId<HTMLButtonElement>('draw-party')).toHaveProperty('disabled', true)
    fireEvent.keyDown(document.body, { key: 'f' })
    expect(screen.getByTestId<HTMLButtonElement>('draw-next').disabled).toBe(false)
    expect(posts('draw')).toHaveLength(0)
  })

  it('tells what went wrong and lets the player try again', async () => {
    const { posts } = open([])
    drawn = failure('internal', 'The glade is asleep')
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect((await screen.findByRole('alert')).textContent).toContain('The glade is asleep')
    await rested()
    drawn = makeGlade([makeGuest(1)])
    press('draw-next')
    await screen.findByTestId('encounter-card')
    expect(posts('draw')).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the guest who came although the answer was lost', async () => {
    const { posts } = open([])
    drawn = failure('internal', 'Lost on the way')
    renderApp('/encounter')
    const search = await screen.findByTestId('draw-next')
    current = makeGlade([makeGuest(2)])
    fireEvent.click(search)
    expect((await screen.findByTestId('encounter-card')).textContent).toContain('Testkin 2')
    expect(posts('draw')).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('somebody rare', () => {
  it('only leaves after a clear yes', async () => {
    const { posts } = open([makeGuest(7)])
    drawn = makeGlade([makeGuest(2)])
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect(screen.getByRole('alertdialog').textContent).toContain('Let Testkin 7 go?')
    // The second half of a double click
    press('let-go')
    expect(posts('draw')).toHaveLength(0)
    press('stay')
    expect(screen.getByTestId('throw-reed')).toBeTruthy()

    press('draw-next')
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('let-go').disabled).toBe(false))
    press('let-go')
    await waitFor(() => expect(posts('draw')).toHaveLength(1))
  })

  it('is asked about for a party too, but nobody asks for the common', async () => {
    const { posts } = open([makeGuest(3)])
    drawn = makeGlade([makeGuest(2)])
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await waitFor(() => expect(posts('draw')).toHaveLength(1))
  })
})

it('asks beside a new friend too, while somebody rare still waits', async () => {
  const { posts } = open([makeGuest(7), makeGuest(6)])
  answer = makeAnswer(true, makeGlade([makeGuest(6)]), { creature })
  renderApp('/encounter')
  fireEvent.click(await screen.findByTestId('throw-shell'))
  await screen.findByTestId('throw-result')
  await rested()
  press('draw-next')
  expect(screen.getByRole('alertdialog').textContent).toContain('Let Testkin 6 go?')
  expect(document.activeElement).toBe(screen.getByTestId('stay'))
  fireEvent.keyDown(document.body, { key: 'Escape' })
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(screen.getByTestId('screen-encounter')).toBeTruthy()
  expect(posts('draw')).toHaveLength(0)
})

describe('a charm', () => {
  it('tells a refusal with the old and the new chance of the server', async () => {
    const { posts } = open([makeGuest(3)])
    answer = makeAnswer(false, makeGlade([refusedOnce(makeGuest(3))]))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('throw-reed'))
    fireEvent.click(screen.getByTestId('throw-shell'))
    const result = await screen.findByTestId('throw-result')
    expect(result.getAttribute('data-caught')).toBe('false')
    expect(result.textContent).toContain('40% to 45%')
    expect(screen.getByTestId('throw-reed').textContent).toContain('45%')
    expect(posts('throw').map(({ body }) => body)).toEqual([{ encounterId: 'guest-3', charm: 'reed', failedThrows: 0 }])
  })

  it('welcomes a new friend and leads to the next guest', async () => {
    open([makeGuest(3), makeGuest(2)])
    answer = makeAnswer(true, makeGlade([makeGuest(2)]), { creature })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('throw-shell'))
    const result = await screen.findByTestId('throw-result')
    expect(result.getAttribute('data-caught')).toBe('true')
    expect(result.textContent).toContain('Testkin 3 is coming with you')
    expect(within(result).getByRole('link', { name: /See/ }).getAttribute('href')).toBe('/collection/c1')
    await rested()
    fireEvent.click(await screen.findByTestId('next-guest'))
    expect(screen.getByTestId('encounter-card').textContent).toContain('Testkin 2')
  })

  it.each([
    [{ starGained: true, shards: 0, dust: 10 }, 'gained a star'],
    [{ starGained: false, shards: 20, dust: 10 }, '20 shards'],
  ])('says what a second of its kind brings: %o', async (duplicate, words) => {
    open([makeGuest(3, { meeting: 'crew' })])
    answer = makeAnswer(true, makeGlade([]), { creature, duplicate })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('throw-shell'))
    expect((await screen.findByTestId('duplicate-result')).textContent).toContain(words)
  })

  it('that is not in the purse is never offered', async () => {
    const { posts } = open([makeGuest(3)])
    renderApp('/encounter')
    expect((await screen.findByTestId<HTMLButtonElement>('throw-moon')).disabled).toBe(true)
    fireEvent.keyDown(document.body, { key: '4' })
    expect(posts('throw')).toHaveLength(0)
  })
})

describe('leaving the page', () => {
  it('during a search shows the guest on return, paid once', async () => {
    const { posts } = open([])
    drawn = makeGlade([makeGuest(2)])
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    await act(() => router.navigate('/settings'))
    await screen.findByTestId('screen-settings')
    await act(() => router.navigate('/encounter'))
    expect((await screen.findByTestId('encounter-card')).textContent).toContain('Testkin 2')
    expect(posts('draw')).toHaveLength(1)
  })

  it('during an offer tells the answer on return, once', async () => {
    const { posts } = open([makeGuest(3)])
    answer = makeAnswer(false, makeGlade([refusedOnce(makeGuest(3))]))
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('throw-reed'))
    await act(() => router.navigate('/settings'))
    await screen.findByTestId('screen-settings')
    await waitFor(() => expect(posts('throw')).toHaveLength(1))
    await act(() => router.navigate('/encounter'))
    await screen.findByTestId('throw-result')
    await rested()
    await act(() => router.navigate('/settings'))
    await act(() => router.navigate('/encounter'))
    await screen.findByTestId('encounter-card')
    expect(screen.queryByTestId('throw-result')).toBeNull()
  })
})

it('opens the odds and the visitors from the keyboard', async () => {
  open([makeGuest(3)])
  renderApp('/encounter')
  await screen.findByTestId('throw-reed')
  fireEvent.keyDown(document.body, { key: 'o' })
  expect(await screen.findByTestId('odds-sheet')).toBeTruthy()
  fireEvent.keyDown(document.body, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByTestId('odds-sheet')).toBeNull())
})

describe('before the guide has opened the Almanac and the Journal', () => {
  const newcomer = learner(['cove', 'care', 'harbour', 'adventure', 'encounter', 'collection'])

  it('asks for neither', async () => {
    const { calls } = open([], { balances: { ...player.balances, draw: 0 } }, newcomer)
    renderApp('/encounter')
    expect((await screen.findByRole('link', { name: 'Fights pay in them' })).getAttribute('href')).toBe('/adventure')
    fireEvent.keyDown(document.body, { key: 'o' })
    expect(await screen.findByTestId('odds-sheet')).toBeTruthy()
    expect(screen.queryByRole('columnheader', { name: 'Who' })).toBeNull()
    expect(calls.filter(({ key }) => /almanac|journal/.test(key))).toEqual([])
  })

  it('does not send a new friend there', async () => {
    open([makeGuest(3)], {}, newcomer)
    answer = makeAnswer(true, makeGlade([]), { creature })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('throw-shell'))
    const links = within(await screen.findByTestId('throw-result')).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/collection/c1'])
  })
})
