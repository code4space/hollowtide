import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Feature, GoalView, JournalView } from '@hollowtide/contracts'
import { learner, mockApi, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { TimeLeft } from './TimeLeft'
import { formatCountdown } from './time'
import { addUp, firstReadyPage, metalOf, pageNamed, urgentFirst } from './goals'
import { LADDERS } from '../../../../api/src/content/goals/ladders'
import { senderOf, sketchOf, stampColumn } from './journalArt'

const goal = (id: string, patch: Partial<GoalView> = {}): GoalView => ({
  id, kind: 'side', topic: 'combat', title: `Goal ${id}`, text: 'Do it.', progress: 1, target: 3, reward: { dust: 20 },
  titleReward: null, state: 'active', step: null, familiar: null, ...patch,
})
const journal = (goals: GoalView[]): JournalView => ({
  goals, dailyEndsAt: '2030-01-02T00:00:00.000Z', weeklyEndsAt: '2030-01-07T00:00:00.000Z', titles: [], titleId: null,
})

describe('countdown text', () => {
  const now = Date.parse('2030-01-01T00:00:00Z')

  it.each([
    ['2030-01-03T04:30:00Z', '2d 4h'],
    ['2030-01-01T05:12:59Z', '5h 12m'],
    ['2030-01-01T00:12:05Z', '12m 05s'],
    ['2029-12-31T23:59:00Z', 'any moment'],
  ])('counts down to %s', (endsAt, text) => {
    expect(formatCountdown(endsAt, now)).toBe(text)
  })

  it('reads the same instant written in any zone', () => {
    expect(formatCountdown('2030-01-01T07:00:00+07:00', now - 60_000)).toBe('1m 00s')
  })

  afterEach(() => vi.useRealTimers())

  it('ticks and reports the reset once', () => {
    vi.useFakeTimers({ now })
    const onEnd = vi.fn()
    render(<TimeLeft label="New errands in" endsAt="2030-01-01T00:00:02Z" onEnd={onEnd} />)
    expect(screen.getByTestId('countdown').textContent).toBe('New errands in 0m 02s')
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByTestId('countdown').textContent).toBe('New errands in any moment')
    expect(onEnd).toHaveBeenCalledTimes(1)
  })
})

describe('log order', () => {
  it('puts ready entries first and claimed ones last', () => {
    const goals = [goal('a', { state: 'claimed' }), goal('b'), goal('c', { state: 'ready' })]
    expect(urgentFirst(goals).map(({ id }) => id)).toEqual(['c', 'b', 'a'])
    expect([1, 2, 3].map((at) => metalOf(at, 3))).toEqual(['Bronze', 'Silver', 'Gold'])
  })

  it('finds a page by its name or by one kind on it', () => {
    expect(['errands', 'daily', 'weekly', 'side', 'nowhere'].map((name) => pageNamed(name)?.id)).toEqual(['errands', 'errands', 'errands', 'side', undefined])
  })

  it('opens where something waits, or at the story', () => {
    expect(firstReadyPage([goal('w', { kind: 'weekly', state: 'ready' })]).id).toBe('errands')
    expect(firstReadyPage([goal('w', { kind: 'weekly' })]).id).toBe('story')
  })

  it('adds purses together', () => {
    expect(addUp([{ dust: 20, draw: 1 }, { dust: 5 }, {}])).toEqual({ dust: 25, draw: 1 })
  })
})

describe('pictures for goals', () => {
  it('draws unknown ones as their topic, place or keeper', () => {
    expect(stampColumn(goal('ladder-guards-2'))).toBe(1)
    expect(stampColumn(goal('ladder-new-1', { topic: 'tower' }))).toBe(21)
  })

  it('gives every ladder a stamp of its own', () => {
    const ladders = new Map(LADDERS.map((step) => [step.id.replace(/-\d+$/, ''), stampColumn(step)]))
    expect(new Set(ladders.values()).size).toBe(ladders.size)
    expect(sketchOf('story-kiln-warden')).toEqual({ src: '/journal/story-kiln-warden.png', place: 'Kiln Atoll' })
    expect(sketchOf('story-new-camp').place).toBe('Somewhere out there')
    expect(senderOf('side-moth-tower').name).toBe('Moth')
    expect(senderOf('side-somebody').name).toBe('Oddment')
  })
})

describe('journal screen', () => {
  it('claims a ready goal and shows what was gained', async () => {
    const ready = goal('g1', { state: 'ready', progress: 3, titleReward: 'Held the Rope' })
    const calls = mockApi({
      ...signedInHandlers,
      'GET journal': () => ({ body: journal([ready]) }),
      'POST journal/claim': () => ({ body: { journal: journal([{ ...ready, state: 'claimed' }]), balances: { pearl: 2 } } }),
    })
    renderApp('/journal')
    fireEvent.click(await screen.findByTestId('claim-g1'))
    expect((await screen.findByTestId('claim-result')).textContent).toContain('Pearl Charm+2')
    expect(screen.getByTestId('claim-result').textContent).toContain('Held the Rope')
    await waitFor(() => expect(screen.queryByTestId('claim-g1')).toBeNull())
    expect(screen.getByTestId('goal-g1').textContent).toContain('Logged')
    expect(calls.find(({ key }) => key === 'POST journal/claim')?.body).toEqual({ goalId: 'g1' })
  })

  it('lets the reward be read before anybody has news', async () => {
    const OPEN: Feature[] = ['cove', 'harbour', 'journal']
    const ready = goal('g1', { state: 'ready', progress: 3 })
    let who = learner(OPEN, { id: 'pages', to: '/journal' })
    localStorage.setItem('hollowtide.guide.p1', JSON.stringify({ seen: OPEN, visited: OPEN, hints: ['claim'], offered: OPEN, told: 'pages', folded: false, goodbye: false }))
    mockApi({
      ...signedInHandlers,
      'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }),
      'GET player': () => ({ body: who }),
      'GET journal': () => ({ body: journal([ready]) }),
      'POST journal/claim': () => {
        who = learner([...OPEN, 'bonds', 'evolution'], { id: 'wishes', task: 'Make it curious', to: '/cove' })
        return { body: { journal: journal([{ ...ready, state: 'claimed' }]), balances: { pearl: 2 } } }
      },
    })
    renderApp('/journal')
    fireEvent.click(await screen.findByTestId('claim-g1'))
    await screen.findByTestId('claim-result')
    await waitFor(() => expect(screen.getByTestId('guide-token').textContent).toContain('Make it curious'))
    expect(screen.queryByTestId('news-card')).toBeNull()
    fireEvent.click(screen.getByTestId('claim-close'))
    // Wishes are Perrin's next task, so only the other one is news
    expect((await screen.findByTestId('news-card')).textContent).toContain('Evolution')
    expect(screen.getByTestId('news-card').textContent).not.toContain('Wishes')
  })

  it('shows why a claim was refused', async () => {
    mockApi({
      ...signedInHandlers,
      'GET journal': () => ({ body: journal([goal('g1', { state: 'ready' })]) }),
      'POST journal/claim': () => ({ status: 409, body: { error: { code: 'already_claimed', message: 'You already collected this reward' } } }),
    })
    renderApp('/journal')
    fireEvent.click(await screen.findByTestId('claim-g1'))
    expect(await screen.findByText('You already collected this reward')).toBeTruthy()
    expect(screen.queryByTestId('claim-result')).toBeNull()
  })

  it('has a line for an empty page and lists locked titles', async () => {
    mockApi({ ...signedInHandlers, 'GET journal': () => ({ body: journal([goal('s', { titleReward: 'Lamp Carrier' })]) }) })
    renderApp('/journal?tab=daily')
    expect((await screen.findByTestId('empty-state')).textContent).toContain('No errands today')
    fireEvent.click(screen.getByTestId('change-title'))
    expect(screen.getByTestId('title-sheet').textContent).toContain('Lamp Carrier Finish "Goal s"')
    expect(screen.getByTestId('title-sheet').textContent).toMatch(/level \d+\. \d+ wins?, \d+ loss(es)?\./)
  })

  it('claims everything that is ready, one call each', async () => {
    let goals = [goal('g1', { state: 'ready' }), goal('g2', { state: 'ready', kind: 'weekly', reward: { dust: 5 } }), goal('g3')]
    const calls = mockApi({
      ...signedInHandlers,
      'GET journal': () => ({ body: journal(goals) }),
      'POST journal/claim': (body) => {
        const { goalId } = body as { goalId: string }
        const paid = goals.find(({ id }) => id === goalId)!
        goals = goals.map((each) => (each === paid ? { ...each, state: 'claimed' } : each))
        return { body: { journal: journal(goals), balances: paid.reward } }
      },
    })
    renderApp('/journal')
    fireEvent.click(await screen.findByTestId('claim-all'))
    expect((await screen.findByTestId('claim-result')).textContent).toContain('2 entries logged')
    expect(screen.getByTestId('claim-result').textContent).toContain('Dust+25')
    expect(calls.filter(({ key }) => key === 'POST journal/claim').map(({ body }) => body)).toEqual([{ goalId: 'g1' }, { goalId: 'g2' }])
    await waitFor(() => expect(screen.queryByTestId('claim-all')).toBeNull())
  })

  it('keeps a stamped story entry open until the page is turned', async () => {
    const [one, two] = [goal('story-kiln-camp', { kind: 'story', state: 'ready', title: 'One' }), goal('story-kiln-warden', { kind: 'story', title: 'Two' })]
    mockApi({
      ...signedInHandlers,
      'GET journal': () => ({ body: journal([one]) }),
      'POST journal/claim': () => ({ body: { journal: journal([{ ...one, state: 'claimed' }, two]), balances: { dust: 20 } } }),
    })
    renderApp('/journal')
    fireEvent.click(await screen.findByTestId('claim-story-kiln-camp'))
    fireEvent.click(await screen.findByTestId('story-turn'))
    expect(screen.getByTestId('goal-story-kiln-warden').textContent).toContain('Two')
    fireEvent.click(screen.getByTestId('story-mark-story-kiln-camp'))
    expect(screen.getByTestId('goal-story-kiln-camp').textContent).toContain('Logged')
  })

  it('shows one stamp in detail, the first that is ready', async () => {
    const ladder = (id: string, patch: Partial<GoalView>) => goal(id, { kind: 'achievement', step: { at: 1, of: 3 }, ...patch })
    mockApi({ ...signedInHandlers, 'GET journal': () => ({ body: journal([ladder('ladder-wins-1', {}), ladder('ladder-kin-1', { state: 'ready', topic: 'collect' })]) }) })
    renderApp('/journal?tab=achievement')
    expect(await screen.findByTestId('claim-ladder-kin-1')).toBeTruthy()
    fireEvent.click(screen.getByTestId('goal-ladder-wins-1'))
    expect(screen.queryByTestId('claim-ladder-kin-1')).toBeNull()
    fireEvent.click(screen.getByTestId('topic-collect'))
    expect(screen.queryByTestId('goal-ladder-wins-1')).toBeNull()
  })
})
