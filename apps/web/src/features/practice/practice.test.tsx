import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BattleAction, Feature, PracticeId, PracticeView } from '@hollowtide/contracts'
import { guideFor, learner, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { loadFights } from '../../test/realFights'
import { renderApp } from '../../test/renderApp'
import { FACES } from './elements/faces'
import { LINE } from './evolution/rehearsal'

const ids: PracticeId[] = ['turns', 'elements', 'together', 'ultimates', 'captain', 'evolution', 'catching']
const NEEDS: Record<PracticeId, Feature> = { turns: 'harbour', elements: 'harbour', together: 'encounter', ultimates: 'encounter', captain: 'captain', weather: 'arena', evolution: 'evolution', catching: 'encounter' }
const EARLY: Feature[] = ['cove', 'starter', 'care', 'harbour', 'adventure']
const LATER: Feature[] = [...EARLY, 'encounter', 'collection', 'captain']

const boardFor = (open: readonly Feature[], done: readonly PracticeId[] = []): { lessons: PracticeView[] } => ({
  lessons: ids.map((id) => ({ id, title: `Lesson ${id}`, text: `About ${id}`, feature: NEEDS[id], reward: { dust: 15 }, battle: !['evolution', 'catching'].includes(id), open: open.includes(NEEDS[id]), done: done.includes(id) })),
})

function serve({ someone = player, done = [] as PracticeId[], ...more }: { someone?: typeof player; done?: PracticeId[] } & Record<string, unknown> = {}) {
  const handlers = more as Parameters<typeof mockApi>[0]
  return mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 't', player: someone } }),
    'GET player': () => ({ body: someone }),
    'GET guide': () => ({ body: guideFor(someone) }),
    'GET practice': () => ({ body: boardFor(someone.journey.open, done) }),
    ...handlers,
  })
}

let fights: Awaited<ReturnType<typeof loadFights>>
beforeAll(async () => { fights = await loadFights() }, 30_000)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

// The page plays against the engine of the server
function serveFight(lesson: PracticeId, seed = 1) {
  const fight = fights(lesson, seed)
  let { battle } = fight.opening
  let isOn = false
  return serve({
    [`POST practice/${lesson}/start`]: () => {
      isOn = true
      return { body: fight.opening }
    },
    'GET battles/active': () => ({ body: { battle: isOn ? battle : null } }),
    [`POST battles/${battle.id}/actions`]: (body: unknown) => {
      const step = fight.act((body as { action: BattleAction }).action)
      battle = step.battle
      return { body: step }
    },
  })
}
const coach = () => screen.findByTestId('coach', {}, { timeout: 4000 })

const EMPTY_REWARDS = { trainerExp: 0, creatures: [], exiled: null, story: [], summary: [], stirring: [] }

describe('the board of lessons', () => {
  it('shows all seven, what is open, what is learned and what comes next', async () => {
    serve({ someone: learner(EARLY), done: ['turns'] })
    renderApp('/practice')
    const list = await screen.findByRole('list', { name: 'Lessons' })
    const states = within(list).getAllByTestId(/^practice-[a-z]+$/).map((slate) => slate.dataset.state)
    expect(states).toEqual(['done', 'open', 'locked', 'locked', 'locked', 'locked', 'locked'])
    expect(screen.getByTestId('practice-elements').dataset.next).toBe('true')
    expect(within(screen.getByTestId('practice-captain')).queryByRole('button')).toBeNull()
    expect((await within(screen.getByTestId('practice-captain')).findByText(/Win the first fight/)).textContent).toBeTruthy()
    expect(screen.getByTestId('practice-count').textContent).toBe('1 of 7 learned')
  })

  it('sends whoever left a fight open back to it', async () => {
    const { opening } = fights('turns', 1)
    serve({ 'GET battles/active': () => ({ body: { battle: opening.battle } }) })
    renderApp('/practice')
    expect((await screen.findByTestId('resume-battle')).getAttribute('href')).toBe('/battle')
    expect(screen.getByTestId<HTMLButtonElement>('practice-start-turns').disabled).toBe(true)
  })

  it('leads an unknown address back to the board', async () => {
    serve()
    const { router } = renderApp('/practice/knitting')
    await screen.findByTestId('screen-practice')
    expect(router.state.location.pathname).toBe('/practice')
  })
})

describe('a lesson in a fight', () => {
  it('talks, waits for the player, and says what happened', async () => {
    serveFight('turns')
    renderApp('/practice')
    fireEvent.click(await screen.findByTestId('practice-start-turns'))
    expect((await coach()).textContent).toContain('nobody gets hurt')
    fireEvent.click(screen.getByTestId('coach-next'))
    expect((await coach()).textContent).toContain('Choose Attack')
    // Nothing to click away, the player does it
    expect(screen.queryByTestId('coach-next')).toBeNull()

    fireEvent.click(screen.getByTestId('command-attack'))
    fireEvent.click(document.querySelector('[data-testid^="command-target-b"]')!)
    await waitFor(() => expect(screen.getByTestId('coach').textContent).toMatch(/\d+ damage/), { timeout: 4000 })
    expect(screen.getByRole('img', { name: '1 of 5 things learned' })).toBeTruthy()
  })

  it('never blocks another move, and answers it', async () => {
    serveFight('turns')
    renderApp('/practice')
    fireEvent.click(await screen.findByTestId('practice-start-turns'))
    await coach()
    fireEvent.click(screen.getByTestId('command-defend'))
    await waitFor(() => expect(screen.getByTestId('coach').textContent).toContain('That works too'), { timeout: 4000 })
  })

  it('keeps quiet for good when asked to, also after a reload', async () => {
    serveFight('turns')
    const first = renderApp('/practice')
    fireEvent.click(await screen.findByTestId('practice-start-turns'))
    await coach()
    fireEvent.click(screen.getByTestId('coach-enough'))
    expect(screen.queryByTestId('coach')).toBeNull()
    expect(screen.getByTestId('command-attack')).toBeTruthy()
    await act(() => first.router.navigate('/settings'))
    renderApp('/battle')
    await waitFor(() => expect(screen.getAllByTestId('screen-battle').length).toBeGreaterThan(0))
    expect(screen.queryByTestId('coach')).toBeNull()
  })

  it('leaves every other fight alone', async () => {
    const { opening } = fights('turns', 1)
    serve({ 'GET battles/active': () => ({ body: { battle: { ...opening.battle, mode: 'arena', lesson: null } } }) })
    renderApp('/battle')
    await screen.findByTestId('command-attack')
    expect(screen.queryByTestId('coach')).toBeNull()
  })

  it('ends with three lines, the first reward and the next lesson', async () => {
    const { opening } = fights('turns', 1)
    const won = { ...opening.battle, winner: 0 as const, activeUnit: null, rewards: { ...EMPTY_REWARDS, balances: { reed: 2, dust: 15 } } }
    serve({ done: ['turns'], 'GET battles/active': () => ({ body: { battle: won } }) })
    renderApp('/battle')
    const end = await screen.findByTestId('lesson-end')
    expect(within(end).getAllByRole('listitem').filter((line) => line.closest('ol'))).toHaveLength(3)
    expect(end.textContent).toContain('the first time only')
    expect(within(end).getByTestId('lesson-next').textContent).toBe('Next: Lesson elements')
  })
})

describe('the wheel of elements', () => {
  it('says for each what it beats and what it fears', async () => {
    serve()
    renderApp('/practice/elements')
    fireEvent.click(await screen.findByTestId('wheel-stone'))
    expect(screen.getByTestId('wheel-said').textContent).toBe('Stone beats Spark and Lumen. It fears Bloom and Frost.')
    expect(screen.getByTestId('wheel-lumen').dataset.relation).toBe('prey')
    expect(screen.getByTestId('wheel-bloom').dataset.relation).toBe('hunter')
    expect(screen.getAllByTestId(/^wheel-[a-z]+$/).filter(({ dataset }) => dataset.element)).toHaveLength(10)
  })

  it('shows one blow on three targets', async () => {
    serve()
    renderApp('/practice/elements')
    for (const [effect, damage] of [['weak', '60'], ['normal', '40'], ['resist', '27']]) {
      fireEvent.click(await screen.findByTestId(`match-${effect}`))
      expect(document.querySelector('.match-number')!.textContent).toBe(damage)
    }
  })

  it('asks five questions and explains every answer', async () => {
    serve()
    renderApp('/practice/elements')
    fireEvent.click(await screen.findByTestId('school-tab-quiz'))
    for (let at = 0; at < 5; at += 1) {
      const quiz = screen.getByTestId('quiz')
      fireEvent.click(within(quiz).getAllByRole('button')[0]!)
      expect(within(quiz).getByRole('status').textContent).toMatch(/^(Yes|Hm)\. /)
      expect(quiz.querySelectorAll('[data-verdict="right"]')).toHaveLength(1)
      fireEvent.click(screen.getByTestId('quiz-next'))
    }
    expect(screen.getByTestId('quiz-end').textContent).toContain('of 5')
    expect(Object.keys(FACES)).toHaveLength(10)
  })
})

describe('the lesson about growing up', () => {
  it('fills the knots by hand, changes once, and then asks which way', async () => {
    const calls = serve({ 'POST practice/evolution/finish': () => ({ body: { ...boardFor(player.journey.open, ['evolution']), board: boardFor(player.journey.open, ['evolution']), balances: { shell: 1, dust: 25 } } }) })
    renderApp('/practice/evolution')
    const [first, second] = LINE
    const [path] = first.evolutions
    await screen.findByTestId(`way-${path!.speciesId}`)
    for (const deed of ['level', 'dust', 'memory']) {
      fireEvent.click(screen.getByTestId(`deed-${deed}`))
      fireEvent.click(screen.getByTestId(`deed-${deed}`))
    }
    expect(screen.getByTestId(`way-${path!.speciesId}`).dataset.ready).toBe('true')
    fireEvent.click(screen.getByTestId(`open-${path!.speciesId}`))
    fireEvent.click(await screen.findByTestId('evolve-confirm'))
    expect((await screen.findByTestId('grown', {}, { timeout: 3000 })).textContent).toContain(path!.species!.name)
    fireEvent.click(screen.getByTestId('grown-next'))

    for (const { speciesId } of second.evolutions) expect(screen.getByTestId(`way-${speciesId}`)).toBeTruthy()
    for (const deed of screen.getAllByTestId(/^deed-/)) {
      fireEvent.click(deed)
      if (deed.isConnected) fireEvent.click(deed)
    }
    const branch = second.evolutions[1]!
    fireEvent.click(screen.getByTestId(`open-${branch.speciesId}`))
    fireEvent.click(await screen.findByTestId('evolve-confirm'))
    fireEvent.click(await screen.findByTestId('grown-next', {}, { timeout: 3000 }))
    expect((await screen.findByTestId('lesson-end')).textContent).toContain('the first time only')
    // A rehearsal sends nothing but its end
    expect(calls.filter(({ key }) => key.startsWith('POST') && !key.includes('auth')).map(({ key }) => key)).toEqual(['POST practice/evolution/finish'])
  })
})

describe('the lesson about catching', () => {
  it('goes from bait over the rings to the sum, three times', async () => {
    const calls = serve({ 'POST practice/catching/finish': () => ({ body: { board: boardFor(player.journey.open, ['catching']), balances: {} } }) })
    renderApp('/practice/catching')
    for (const [round, said] of [['30%', 'shakes its head'], ['37.5%', 'shakes its head'], ['45%', 'stays']].entries()) {
      fireEvent.click(await screen.findByTestId('bait-reed'))
      expect(screen.getByTestId('approach-stage')).toBeTruthy()
      fireEvent.click(screen.getByTestId('approach-steady'))
      expect(screen.getByTestId('reckoning').textContent).toContain(round === 0 ? '\u00d7 1.75' : 'Trust')
      fireEvent.click(screen.getByTestId('catching-ask'))
      expect(screen.getByRole('heading', { level: 2 }).textContent).toContain(said[1])
      fireEvent.click(screen.getByTestId('catching-next'))
    }
    await screen.findByTestId('lesson-end')
    expect(calls.filter(({ key }) => key === 'POST practice/catching/finish')).toHaveLength(1)
  })
})

describe('the way to the lessons', () => {
  it('hangs at the harbour and stands in the Journal', async () => {
    serve({ 'GET journal': () => ({ body: { goals: [], dailyEndsAt: '2030-01-02T00:00:00.000Z', weeklyEndsAt: '2030-01-07T00:00:00.000Z', titles: [], titleId: null } }) })
    const { router } = renderApp('/')
    expect((await screen.findByTestId('hub-practice')).getAttribute('href')).toBe('/practice')
    await act(() => router.navigate('/journal?tab=lessons'))
    expect((await screen.findByTestId('lessons-practice')).getAttribute('href')).toBe('/practice')
    expect(screen.getByTestId('lessons-elements').getAttribute('href')).toBe('/practice/elements')
  })
})

describe('an offer from Perrin', () => {
  // This browser met the player before the shore opened
  const met = (offered: Feature[], seen = LATER) => localStorage.setItem('hollowtide.guide.p1', JSON.stringify({ seen, visited: EARLY, hints: [], offered, told: null, folded: false, goodbye: false }))

  it('comes once, where it matters, and takes no for an answer', async () => {
    met(EARLY)
    serve({ someone: learner(LATER) })
    const { router } = renderApp('/encounter')
    expect((await screen.findByTestId('lesson-offer')).dataset.lesson).toBe('catching')
    fireEvent.click(screen.getByTestId('offer-no'))
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
    await act(() => router.navigate('/settings'))
    await act(() => router.navigate('/encounter'))
    await screen.findByTestId('screen-encounter')
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
  })

  it('lets the news have its day, and comes on the next visit', async () => {
    met(EARLY, LATER.filter((feature) => feature !== 'encounter'))
    serve({ someone: learner(LATER) })
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('news-later'))
    await waitFor(() => expect(screen.queryByTestId('news-card')).toBeNull())
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
    await act(() => router.navigate('/settings'))
    await act(() => router.navigate('/encounter'))
    expect(await screen.findByTestId('lesson-offer')).toBeTruthy()
  })

  it('leads into the lesson, and from there back to the real thing', async () => {
    met(EARLY)
    serve({ someone: learner(LATER), 'POST practice/catching/finish': () => ({ body: { board: boardFor(LATER, ['catching']), balances: {} } }) })
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('offer-yes'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/practice/catching'))
    for (let round = 0; round < 3; round += 1) {
      fireEvent.click(await screen.findByTestId('bait-reed'))
      fireEvent.click(screen.getByTestId('approach-steady'))
      fireEvent.click(screen.getByTestId('catching-ask'))
      fireEvent.click(screen.getByTestId('catching-next'))
    }
    expect((await screen.findByTestId('lesson-real')).getAttribute('href')).toBe('/encounter')
  })

  it('is not made to somebody who knows it, or who was here before', async () => {
    met(EARLY)
    serve({ someone: learner(LATER), done: ['catching'] })
    const { router } = renderApp('/encounter')
    await screen.findByTestId('screen-encounter')
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
    met(LATER)
    await act(() => router.navigate('/adventure'))
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
  })
})
