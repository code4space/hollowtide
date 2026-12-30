import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BattleView, Feature } from '@hollowtide/contracts'
import { learner, player } from '../../test/fixtures'
import { boardFor, serveDrill, serveLessons } from '../../test/lessons'
import { loadFights } from '../../test/realFights'
import { renderApp } from '../../test/renderApp'
import { FACES } from './elements/faces'
import { LINE } from './evolution/rehearsal'

const EARLY: Feature[] = ['cove', 'starter', 'care', 'harbour', 'adventure']
const LATER: Feature[] = [...EARLY, 'encounter', 'collection', 'captain']
const EMPTY_REWARDS = { trainerExp: 0, creatures: [], exiled: null, story: [], summary: [], stirring: [] }

let fights: Awaited<ReturnType<typeof loadFights>>
beforeAll(async () => { fights = await loadFights() }, 30_000)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

const withFight = (battle: BattleView) => ({ 'GET battles/active': () => ({ body: { battle } }) })
const slates = (list: HTMLElement) => within(list).getAllByTestId(/^practice-[a-z]+$/).map(({ dataset }) => dataset.state)

describe('the board of lessons', () => {
  it('parts the drills from the rest, and shows what is open, learned and next', async () => {
    serveLessons({ someone: learner(EARLY), done: ['turns'] })
    renderApp('/practice')
    expect(slates(await screen.findByRole('list', { name: 'Drills' }))).toEqual(['done', 'locked', 'locked', 'locked'])
    expect(slates(screen.getByRole('list', { name: 'If you like' }))).toEqual(['open', 'locked', 'locked', 'locked'])
    expect(screen.getByTestId('practice-elements').dataset.next).toBe('true')
    expect(within(screen.getByTestId('practice-captain')).queryByRole('button')).toBeNull()
    expect(await within(screen.getByTestId('practice-captain')).findByText(/Win the first fight/)).toBeTruthy()
    expect(screen.getByTestId('practice-count').textContent).toBe('1 of 8 learned')
  })

  it('says what each one teaches', async () => {
    serveLessons()
    renderApp('/practice')
    const slate = within(await screen.findByTestId('practice-weather'))
    expect(within(slate.getByRole('list', { name: 'What it teaches' })).getByText('Skill of weather')).toBeTruthy()
  })

  it('sends whoever left a fight open back to it', async () => {
    serveLessons({ handlers: withFight(fights('turns').opening.battle) })
    renderApp('/practice')
    expect((await screen.findByTestId('resume-battle')).getAttribute('href')).toBe('/battle')
    expect(screen.getByTestId<HTMLButtonElement>('practice-start-turns').disabled).toBe(true)
  })

  it('leads an unknown address back to the board', async () => {
    serveLessons()
    const { router } = renderApp('/practice/knitting')
    await screen.findByTestId('screen-practice')
    expect(router.state.location.pathname).toBe('/practice')
  })
})

describe('the door of a drill', () => {
  it('starts it once, and leaves no door behind to go back to', async () => {
    const { calls } = serveDrill(fights, 'captain')
    const { router } = renderApp('/practice/captain')
    await screen.findByTestId('drill-card', {}, { timeout: 4000 })
    expect(router.state.location.pathname).toBe('/battle')
    expect(router.state.historyAction).toBe('REPLACE')
    expect(calls.filter(({ key }) => key === 'POST practice/captain/start')).toHaveLength(1)
  })

  it('opens the same drill again where it was left', async () => {
    const calls = serveLessons({ handlers: withFight(fights('captain').opening.battle) })
    const { router } = renderApp('/practice/captain')
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
    expect(calls.some(({ key }) => key.endsWith('/start'))).toBe(false)
  })

  it('stays shut before its time, and asks the server for nothing', async () => {
    const calls = serveLessons({ someone: learner(EARLY) })
    const { router } = renderApp('/practice/weather')
    expect((await screen.findByTestId('practice-weather')).dataset.state).toBe('locked')
    expect(router.state.location.pathname).toBe('/practice')
    expect(calls.some(({ key }) => key.endsWith('/start'))).toBe(false)
  })

  it('lets another open fight go first', async () => {
    serveLessons({ handlers: withFight(fights('turns').opening.battle) })
    const { router } = renderApp('/practice/captain')
    expect(await screen.findByTestId('resume-battle')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/practice')
  })
})

describe('the end of a drill', () => {
  const ended = (winner: 0 | 1): BattleView => ({ ...fights('turns').opening.battle, winner, activeUnit: null, drill: null, rewards: { ...EMPTY_REWARDS, balances: winner === 0 ? { reed: 2, dust: 15 } : {} } })

  it('repeats three lines, pays once and names the next lesson', async () => {
    serveLessons({ done: ['turns'], handlers: withFight(ended(0)) })
    renderApp('/battle')
    const end = await screen.findByTestId('lesson-end')
    expect(within(within(end).getByRole('list', { name: 'What to remember' })).getAllByRole('listitem')).toHaveLength(3)
    expect(end.textContent).toContain('the first time only')
    expect((await within(end).findByTestId('lesson-next')).textContent).toBe('Next: Lesson captain')
  })

  it('leads on along the guide while there is one', async () => {
    serveLessons({ someone: learner(EARLY, { task: 'Land somewhere', to: '/adventure' }), done: ['turns'], handlers: withFight(ended(0)) })
    renderApp('/battle')
    expect((await screen.findByTestId('lesson-onward')).getAttribute('href')).toBe('/adventure')
    expect(screen.getByTestId('lesson-end').textContent).toContain('Land somewhere')
    expect(screen.queryByTestId('lesson-next')).toBeNull()
  })

  it('never leads back into the drill while the guide has not heard of the win', async () => {
    serveLessons({ someone: learner(EARLY, { task: 'Finish the drill', to: '/practice/turns' }), done: ['turns'], handlers: withFight(ended(0)) })
    const { router } = renderApp('/battle')
    const onward = await screen.findByTestId('lesson-onward')
    expect(onward.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(onward)
    expect(router.state.location.pathname).toBe('/battle')
    expect(screen.getByTestId('lesson-end').textContent).not.toContain('Finish the drill')
  })

  it('offers another try to whoever left early', async () => {
    serveLessons({ handlers: withFight(ended(1)) })
    renderApp('/battle')
    expect((await screen.findByTestId('lesson-again')).textContent).toBe('Try again')
    expect(screen.getByTestId('lesson-end').textContent).toContain('Nobody is hurt')
  })
})

describe('the wheel of elements', () => {
  it('says for each what it beats and what it fears', async () => {
    serveLessons()
    renderApp('/practice/elements')
    fireEvent.click(await screen.findByTestId('wheel-stone'))
    expect(screen.getByTestId('wheel-said').textContent).toBe('Stone beats Spark and Lumen. It fears Bloom and Frost.')
    expect(screen.getByTestId('wheel-lumen').dataset.relation).toBe('prey')
    expect(screen.getByTestId('wheel-bloom').dataset.relation).toBe('hunter')
    expect(screen.getAllByTestId(/^wheel-[a-z]+$/).filter(({ dataset }) => dataset.element)).toHaveLength(10)
  })

  it('shows one blow on three targets', async () => {
    serveLessons()
    renderApp('/practice/elements')
    for (const [effect, damage] of [['weak', '60'], ['normal', '40'], ['resist', '27']]) {
      fireEvent.click(await screen.findByTestId(`match-${effect}`))
      expect(document.querySelector('.match-number')!.textContent).toBe(damage)
    }
  })

  it('asks five questions and explains every answer', async () => {
    serveLessons()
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
    const calls = serveLessons({ handlers: { 'POST practice/evolution/finish': () => ({ body: { board: boardFor(player.journey.open, ['evolution']), balances: { shell: 1, dust: 25 } } }) } })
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
  it('is played, can be skipped by whoever knows it, and is paid once', async () => {
    const calls = serveLessons({ handlers: { 'POST practice/catching/finish': () => ({ body: { board: boardFor(player.journey.open, ['catching']), balances: {} } }) } })
    renderApp('/practice/catching')
    expect((await screen.findByTestId('approach-lesson')).dataset.task).toBe('perfect')
    expect(screen.queryByTestId('approach-steady')).toBeNull()
    fireEvent.click(screen.getByTestId('lesson-skip'))
    expect(screen.queryByTestId('approach-lesson')).toBeNull()
    fireEvent.click(screen.getByTestId('approach-steady'))
    expect(screen.getByTestId('catching-over').textContent).toContain('Mopewing stays')
    // Only the whole approach comes again
    fireEvent.click(screen.getByTestId('catching-again'))
    expect(screen.queryByTestId('approach-lesson')).toBeNull()
    fireEvent.click(screen.getByTestId('approach-steady'))
    fireEvent.click(screen.getByTestId('catching-next'))
    await screen.findByTestId('lesson-end')
    // The shore does not explain it a second time
    expect(JSON.parse(localStorage.getItem('glade.learnt')!)).toEqual(expect.arrayContaining(['touch', 'hold']))
    expect(calls.filter(({ key }) => key === 'POST practice/catching/finish')).toHaveLength(1)
  })
})

describe('the way to the lessons', () => {
  it('hangs at the harbour and stands in the Journal', async () => {
    serveLessons({ handlers: { 'GET journal': () => ({ body: { goals: [], dailyEndsAt: '2030-01-02T00:00:00.000Z', weeklyEndsAt: '2030-01-07T00:00:00.000Z', titles: [], titleId: null } }) } })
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
    serveLessons({ someone: learner(LATER) })
    const { router } = renderApp('/encounter')
    expect((await screen.findByTestId('lesson-offer')).dataset.lesson).toBe('catching')
    fireEvent.click(screen.getByTestId('offer-no'))
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
    await act(() => router.navigate('/settings'))
    await act(() => router.navigate('/encounter'))
    await screen.findByTestId('screen-encounter')
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
  })

  it('comes before the first search, and before any news', async () => {
    met(EARLY, EARLY)
    serveLessons({ someone: learner(LATER, { id: 'company', to: '/encounter' }) })
    renderApp('/encounter')
    expect(await screen.findByTestId('lesson-offer')).toBeTruthy()
    expect(screen.queryByTestId('news-card')).toBeNull()
  })

  it('leads into the lesson, and from there back to the real thing', async () => {
    met(EARLY)
    serveLessons({ someone: learner(LATER), handlers: { 'POST practice/catching/finish': () => ({ body: { board: boardFor(LATER, ['catching']), balances: {} } }) } })
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('offer-yes'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/practice/catching'))
    fireEvent.click(await screen.findByTestId('lesson-skip'))
    fireEvent.click(screen.getByTestId('approach-steady'))
    fireEvent.click(screen.getByTestId('catching-next'))
    expect((await screen.findByTestId('lesson-real')).getAttribute('href')).toBe('/encounter')
  })

  it('is not made to somebody who knows it, or who was here before', async () => {
    met(EARLY)
    serveLessons({ someone: learner(LATER), done: ['catching'] })
    const { router } = renderApp('/encounter')
    await screen.findByTestId('screen-encounter')
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
    met(LATER)
    await act(() => router.navigate('/adventure'))
    expect(screen.queryByTestId('lesson-offer')).toBeNull()
  })
})
