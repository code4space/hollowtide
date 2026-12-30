import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Feature, PlayerView } from '@hollowtide/contracts'
import { guideFor, isListening, learner, makeBattle, mockApi, player, say, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { EVERY_FEATURE } from './features'
import { useHush, type Quiet } from './hush'

const EARLY: Feature[] = ['cove', 'starter', 'care', 'harbour', 'adventure']
const newcomer = learner(EARLY)
const ALWAYS_ASKED = ['POST auth/refresh', 'GET player', 'GET guide', 'GET account']
const LOCKED = { status: 403, body: { error: { code: 'feature_locked', message: 'Later' } } }

function serve(someone: PlayerView, more: Parameters<typeof mockApi>[0] = {}) {
  let now = someone
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 't', player: now } }),
    'GET player': () => ({ body: now }),
    'GET guide': () => ({ body: guideFor(now) }),
    ...more,
  })
  return { calls, become: (next: PlayerView) => { now = next }, keys: () => [...new Set(calls.map(({ key }) => key))].sort() }
}
// This browser met the player before anything opened
const remember = (seen: Feature[], more = {}) => localStorage.setItem('hollowtide.guide.p1', JSON.stringify({ seen, visited: seen, hints: [], told: null, folded: false, goodbye: false, ...more }))
const escape = () => fireEvent.keyDown(document.body, { key: 'Escape' })

beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null))

describe('a locked page', () => {
  it.each(['/encounter', '/collection', '/collection/c1', '/prepare', '/journal?tab=daily', '/almanac', '/almanac/4', '/tower', '/duel', '/duel/battle'])('stands at %s and asks for none of its data', async (path) => {
    const { keys } = serve(newcomer)
    renderApp(path)
    expect((await screen.findByTestId('locked-first')).textContent).toContain('Win the first fight')
    expect(screen.getByTestId('locked-go').getAttribute('href')).toBe('/adventure')
    expect(screen.queryByTestId('guide-card')).toBeNull()
    expect(keys().filter((key) => !ALWAYS_ASKED.includes(key))).toEqual([])
  })

  it('hears the office, but asks nothing about duels while they are locked', async () => {
    const { keys } = serve(newcomer)
    renderApp('/duel')
    await screen.findByTestId('screen-locked')
    await waitFor(() => expect(isListening()).toBe(true))
    await act(async () => say({ t: 'ready' }))
    expect(keys().filter((key) => /duels|friends/.test(key))).toEqual([])
  })

  it('stands there for the back button too', async () => {
    serve(newcomer)
    const { router } = renderApp('/settings')
    await screen.findByTestId('guide-card')
    await act(() => router.navigate('/tower'))
    expect(await screen.findByTestId('screen-locked')).toBeTruthy()
    await act(() => router.navigate('/settings'))
    await act(() => router.navigate(-1))
    expect(await screen.findByTestId('screen-locked')).toBeTruthy()
  })

  it('offers to try again when the guide does not answer', async () => {
    let isDown = true
    serve(newcomer, { 'GET guide': () => (isDown ? { status: 500, body: { error: { code: 'x', message: 'Down' } } } : { body: guideFor(newcomer) }) })
    renderApp('/tower')
    const retry = await screen.findByRole('button', { name: /try again|retry/i })
    isDown = false
    fireEvent.click(retry)
    expect(await screen.findByTestId('locked-first')).toBeTruthy()
  })

  it('takes over when the server knows better', async () => {
    const { become } = serve(learner([...EARLY, 'tower']), { 'GET tower': () => { become(newcomer); return LOCKED } })
    renderApp('/tower')
    expect(await screen.findByTestId('screen-locked')).toBeTruthy()
  })

  it('opens when the server is ahead of the page', async () => {
    const ahead = learner([...EARLY, 'journal'])
    const { become } = serve(newcomer, {
      'GET guide': () => { become(ahead); return { body: guideFor(ahead) } },
      'GET journal': () => ({ body: { goals: [], dailyEndsAt: '2030-01-02T00:00:00.000Z', weeklyEndsAt: '2030-01-07T00:00:00.000Z', titles: [], titleId: null } }),
    })
    renderApp('/journal')
    expect(await screen.findByTestId('tab-story')).toBeTruthy()
  })

  it('sends a new arrival from the harbour to the beach', async () => {
    serve({ ...learner(['cove'], { to: '/cove' }), needsStarter: true, creatureCount: 0, loadout: [] })
    const { router } = renderApp('/')
    expect(await screen.findByTestId('screen-cove')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/cove')
  })
})

describe('the harbour while the guide runs', () => {
  it('asks only about places that are open', async () => {
    const { keys } = serve(newcomer, { 'GET adventure': () => ({ body: { islands: [], expedition: null } }) })
    renderApp('/')
    await screen.findByTestId('hub-lesson')
    await waitFor(() => expect(keys()).toContain('GET guide'))
    expect(keys().filter((key) => /duels|friends|tower|journal|gacha|almanac/.test(key))).toEqual([])
  })

  it('says what opens a locked place', async () => {
    serve(newcomer, { 'GET adventure': () => ({ body: { islands: [], expedition: null } }) })
    renderApp('/')
    const tower = await screen.findByTestId('hub-tower')
    expect(tower.dataset.state).toBe('locked')
    expect(within(tower).getByText(/locked/)).toBeTruthy()
    expect(screen.getByTestId('hub-adventure').dataset.state).not.toBe('locked')
  })
})

describe('news', () => {
  // The first import of a fight is slow
  beforeAll(() => import('../battle/BattlePage'), 60_000)

  const seen = () => JSON.parse(localStorage.getItem('hollowtide.guide.p1')!).seen as Feature[]

  it('is one card for everything that opened, answers to Escape, and is told once', async () => {
    remember(['cove', 'starter', 'care', 'adventure'])
    serve(learner([...EARLY, 'almanac', 'evolution']))
    renderApp('/settings')
    const card = await screen.findByTestId('news-card')
    expect(within(card).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/almanac', '/collection'])
    expect(screen.getByTestId('guide-voice').textContent).toBe('Open now: The harbour, The Almanac, Evolution')
    escape()
    expect(screen.queryByTestId('news-card')).toBeNull()
    expect(seen()).toEqual(expect.arrayContaining(['harbour', 'almanac', 'evolution']))
  })

  it('has no card for what Perrin sends the player to anyway', async () => {
    remember(['cove', 'starter', 'care', 'harbour'])
    serve(newcomer)
    renderApp('/settings')
    expect((await screen.findByTestId('guide-card')).textContent).toContain('Win the first fight')
    expect(screen.queryByTestId('news-card')).toBeNull()
    expect(seen()).toContain('adventure')
  })

  // A page with something to look at, and nothing else
  const quietly = async (quiet: Quiet) => {
    serve(learner(EARLY, { to: '/adventure' }))
    renderApp('/settings')
    await screen.findByTestId('guide-card')
    return renderHook(() => useHush(true, quiet))
  }

  it('waits for a reward, and Perrin folds his card meanwhile', async () => {
    remember(['cove', 'starter', 'harbour', 'adventure'])
    const { unmount } = renderHook(() => useHush(true, 'aside'))
    serve(newcomer)
    renderApp('/settings')
    expect(await screen.findByTestId('guide-token')).toBeTruthy()
    expect(screen.queryByTestId('news-card')).toBeNull()
    act(unmount)
    expect((await screen.findByTestId('news-card')).textContent).toContain('Looking after a Familiar')
  })

  it('leaves not a word while something is a secret', async () => {
    const { unmount } = await quietly('gone')
    for (const part of ['guide-card', 'guide-token', 'news-card', 'coach-mark', 'lesson-offer']) expect(screen.queryByTestId(part)).toBeNull()
    expect(screen.getByTestId('guide-voice').textContent).toBe('')
    act(unmount)
    expect(screen.getByTestId('guide-voice').textContent).toContain('Win the first fight')
  })

  it('waits until a fight is over', async () => {
    remember(['cove', 'adventure'])
    serve(newcomer, { 'GET battles/active': () => ({ body: { battle: makeBattle() } }) })
    const { router } = renderApp('/battle')
    await screen.findByTestId('screen-battle')
    expect(screen.queryByTestId('news-card')).toBeNull()
    await act(() => router.navigate('/settings'))
    expect(await screen.findByTestId('news-card')).toBeTruthy()
  })

  it('ends with one goodbye, and then nothing is left of the guide', async () => {
    remember([...EVERY_FEATURE])
    serve(player)
    renderApp('/settings')
    fireEvent.click(await screen.findByTestId('news-goodbye'))
    expect(screen.queryByTestId('news-card')).toBeNull()
    expect(screen.queryByTestId('guide-card')).toBeNull()
    expect(screen.queryByTestId('guide-token')).toBeNull()
  })
})

describe('the card', () => {
  it('stays folded on the next page', async () => {
    serve(newcomer)
    const { router } = renderApp('/settings')
    expect((await screen.findByTestId('guide-go')).getAttribute('href')).toBe('/adventure')
    fireEvent.click(screen.getByTestId('guide-fold'))
    expect(screen.getByTestId('guide-token')).toBeTruthy()
    await act(() => router.navigate('/cove'))
    expect(await screen.findByTestId('guide-token')).toBeTruthy()
    expect(screen.queryByTestId('guide-card')).toBeNull()
  })

  it('leaves the Lessons page to speak for itself', async () => {
    const reader = learner([...EARLY, 'journal'], { to: '/adventure' })
    serve(reader, { 'GET journal': () => ({ body: { goals: [], dailyEndsAt: '2030-01-02T00:00:00.000Z', weeklyEndsAt: '2030-01-07T00:00:00.000Z', titles: [], titleId: null } }) })
    renderApp('/journal?tab=lessons')
    expect((await screen.findByTestId('lesson-now')).textContent).toContain('Hits chip away Guard.')
    expect(screen.getByTestId('lesson-ashore').textContent).toContain('Step 1')
    expect(screen.queryByTestId('lesson-company')).toBeNull()
    expect(screen.queryByTestId('guide-card')).toBeNull()
  })
})
