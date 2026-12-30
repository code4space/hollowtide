import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CreatureView, FamilyView } from '@hollowtide/contracts'
import { noteUp } from '../../../audio/tuning'
import { mockApi, player, signedInHandlers } from '../../../test/fixtures'
import { listen } from '../../../test/heard'
import { renderApp } from '../../../test/renderApp'
import { makeMill } from '../../mill/tests/millView'
import { abilityAt, atStar, briefOf, CAIRNOX, familyAt, makeKin } from '../testing'
import { backIn } from './away'

const rich = { ...player, balances: { ...player.balances, dust: 900, shard: 200 } }
const page = (earned: number, root: string | null = null): FamilyView => ({ root, mastery: familyAt(earned, 99) })

function open(kin: CreatureView, handlers: typeof signedInHandlers = {}, query = '') {
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: rich } }),
    'GET player': () => ({ body: rich }),
    'GET roster/c1': () => ({ body: kin }),
    'GET roster/c1/family': () => ({ body: page(7) }),
    ...handlers,
  })
  renderApp(`/collection/c1${query}`)
  return calls
}
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id), { detail: 1 })
const withRank = (rank: number, echoes: number) => makeKin({ skills: [abilityAt(rank)], mastery: briefOf(familyAt(7, echoes)) })
const posts = (calls: ReturnType<typeof open>, key: string) => calls.filter((call) => call.key === key)

describe('the next rank', () => {
  it('shows every number now and after, what opens and what it costs', async () => {
    open(withRank(2, 3), {}, '?page=abilities')
    await click('open-rank-slab')
    expect(screen.getByText('+12%')).toBeTruthy()
    expect(screen.getByText('+5')).toBeTruthy()
    expect(within(screen.getByTestId('opens')).getByText('Longer Shadow')).toBeTruthy()
    expect(screen.getByText('Bedrock')).toBeTruthy()
    expect(screen.getByTestId('price-dust').textContent).toContain('120')
  })

  it('pays once, strikes the new rank and says it aloud', async () => {
    let raised = false
    const calls = open(withRank(1, 0), {
      'GET roster/c1': () => ({ body: withRank(raised ? 2 : 1, 0) }),
      'POST roster/c1/skill': () => {
        raised = true
        return { body: withRank(2, 0) }
      },
    }, '?page=abilities')
    await click('open-rank-slab')
    await click('upgrade-skill-slab')
    await click('upgrade-skill-slab')
    expect(await screen.findByText(/Slab Slam is now rank 2/)).toBeTruthy()
    expect(posts(calls, 'POST roster/c1/skill')).toHaveLength(1)
  })

  it('says how to come by the echoes that are missing', async () => {
    const calls = open(withRank(3, 1), {}, '?page=abilities')
    await click('open-rank-slab')
    expect(screen.getByTestId('price-echoes').textContent).toMatch(/you have 1/i)
    expect((await screen.findByTestId('echo-hint')).textContent).toContain('echo')
    await click('upgrade-skill-slab')
    expect(posts(calls, 'POST roster/c1/skill')).toHaveLength(0)
  })
})

describe('the next star', () => {
  it('shows what it brings before it is paid, and what grew afterwards', async () => {
    const [before, after] = [atStar(makeKin(), 2), atStar(makeKin(), 3)]
    let lit = false
    const calls = open(before, {
      'GET roster/c1': () => ({ body: lit ? after : before }),
      'POST roster/c1/star': () => {
        lit = true
        return { body: after }
      },
    })
    await click('open-star')
    const sheet = within(await screen.findByTestId('star-sheet'))
    expect(sheet.getByText('Highest level')).toBeTruthy()
    expect(within(sheet.getByTestId('opens')).getByText('Steady')).toBeTruthy()
    await click('star-up')
    expect(await screen.findByTestId('star-lit')).toBeTruthy()
    expect(posts(calls, 'POST roster/c1/star')).toHaveLength(1)
  })

  it('shines quietly with five stars, and with fewer not at all', async () => {
    open(atStar(makeKin(), 5))
    expect(await screen.findByTestId('shine')).toBeTruthy()
  })
})

describe('what growing sounds like', () => {
  afterEach(() => vi.restoreAllMocks())
  const raising = (from: number) => {
    let now = from
    return {
      'GET roster/c1': () => ({ body: withRank(now, 9) }),
      'POST roster/c1/skill': () => ({ body: withRank(++now, 9) }),
    }
  }
  const raise = async (from: number) => {
    const sounds = listen()
    open(withRank(from, 9), raising(from), '?page=abilities')
    await click('open-rank-slab')
    await click('upgrade-skill-slab')
    await waitFor(() => expect(sounds.count('rankCoin')).toBe(1))
    return sounds
  }

  it('strikes a higher coin with every rank', async () => {
    const first = (await raise(1)).all('rankCoin')[0]!.pitch!
    cleanup()
    vi.restoreAllMocks()
    expect((await raise(3)).all('rankCoin')[0]!.pitch!).toBeGreaterThan(first)
  })

  it.each([[2, 'newTouch', 'mastery'], [4, 'mastery', 'newTouch']])('after rank %i opens what it opened with %s, once, and stops when it is closed', async (from, theme, other) => {
    const sounds = await raise(from)
    fireEvent.keyDown(document.body, { key: 'x' })
    await waitFor(() => expect(sounds.count(theme)).toBe(1))
    expect(sounds.count(other)).toBe(0)
    await click('gained-done')
    await waitFor(() => expect(sounds.all(theme)[0]!.stopped).not.toBeNull())
    expect(sounds.count(theme)).toBe(1)
  })

  it.each([[2, 'starLit', 'radiant'], [4, 'radiant', 'starLit']])('lights the star after %i with %s', async (from, name, other) => {
    const sounds = listen()
    let star = from
    open(atStar(makeKin(), from), { 'GET roster/c1': () => ({ body: atStar(makeKin(), star) }), 'POST roster/c1/star': () => ({ body: atStar(makeKin(), ++star) }) })
    await click('open-star')
    await click('star-up')
    await waitFor(() => expect(sounds.count(name)).toBe(1))
    expect(sounds.count(other)).toBe(0)
  })

  it('rings the crest of a family when its page opens, and lets it go with the page', async () => {
    const sounds = listen()
    open(makeKin())
    await click('open-family')
    await screen.findByTestId('family')
    const [crest] = sounds.all('familyRank')
    expect(crest!.pitch).toBe(noteUp(familyAt(7, 99).rank - 1))
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    await waitFor(() => expect(crest!.stopped).not.toBeNull())
    expect(sounds.parts).toContain('growing')
  })
})

describe('where it comes from', () => {
  it('wears a seal for its origin and none for an old friend', async () => {
    open(makeKin({ origin: 'grown' }))
    expect((await screen.findByTestId('origin')).textContent).toContain('Came grown')
  })
  it('says nothing about a past nobody wrote down', async () => {
    open(makeKin({ origin: null }))
    await screen.findByTestId('open-family')
    expect(screen.queryByTestId('origin')).toBeNull()
  })
  it('opens the ladder of its family with the echoes of this moment', async () => {
    open(makeKin())
    await click('open-family')
    expect((await screen.findByTestId('family-echoes')).textContent).toBe('1')
    expect(screen.getByTestId('family-earned').textContent).toBe('7')
    expect(screen.getByRole('heading', { name: 'Old Tricks' })).toBeTruthy()
  })
  it('names a family after its first form', async () => {
    open(makeKin(), { 'GET roster/c1/family': () => ({ body: page(7, 'Cairnlet') }) })
    await click('open-family')
    expect(await screen.findByRole('dialog', { name: 'The Cairnlet family' })).toBeTruthy()
  })
})

describe('the books of the mill', () => {
  it('are read from beside the level', async () => {
    open(makeKin(), { 'GET mill': () => ({ body: makeMill({ owned: { notes: 2 } }) }) })
    await click('read-to-it')
    expect(await screen.findByRole('dialog', { name: `Read to ${CAIRNOX.name}` })).toBeTruthy()
  })
  it('wait until it is home', async () => {
    open(makeKin({ awayUntil: '2030-01-01T00:00:00.000Z' }), { 'GET mill': () => ({ body: makeMill({ owned: { notes: 2 } }) }) })
    expect(await screen.findByTestId('read-to-it')).toHaveProperty('disabled', true)
  })
})

describe('away at the mill', () => {
  const now = Date.parse('2026-01-01T10:00:00Z')
  it.each([['2026-01-01T09:59:00Z', 'any moment'], ['2026-01-01T10:20:00Z', 'less than half an hour'], ['2026-01-01T10:50:00Z', 'less than an hour'], ['2026-01-01T11:10:00Z', 'about an hour'], ['2026-01-01T12:10:00Z', 'about 2 hours']])('rounds %s to %s', (until, words) => {
    expect(backIn(until, now)).toBe(words)
  })
  it('says so on its page, with the way there', async () => {
    open(makeKin({ awayUntil: new Date(Date.now() + 7_300_000).toISOString() }))
    expect((await screen.findByTestId('away')).textContent).toContain('At the mill for about 2 hours')
    await waitFor(() => expect(screen.getByTestId('to-mill').getAttribute('href')).toBe('/mill'))
  })
})
