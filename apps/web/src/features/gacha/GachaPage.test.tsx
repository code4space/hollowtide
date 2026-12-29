import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EncounterView, Feature, GachaState, OddsResponse, OfferResult, VisitorsPage } from '@hollowtide/contracts'
import { creature, learner, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { baited, makeAnswer, makeDuplicate, makeGlade, makeGuest, makeOdds, makePlace, makeRing, refusedOnce } from '../../test/guests'
import { listen } from '../../test/heard'
import { renderApp } from '../../test/renderApp'
import { markOffer, markSeen } from './show/memory'

type Failure = { status: number; body: unknown }
let current: GachaState
let drawn: GachaState | Failure | undefined
let laid: GachaState | Failure | undefined
let answer: OfferResult | Failure | undefined
let visitors: VisitorsPage
let odds: OddsResponse

const isFailure = (reply: object): reply is Failure => 'status' in reply
const replyOf = (reply: object | undefined) => (!reply ? { status: 500, body: {} } : isFailure(reply) ? reply : { body: reply })
const failure = (code: string, message: string, status = 500): Failure => ({ status, body: { error: { code, message } } })
// One quick ring, so a test does not wait for five
const quickly = (guest: EncounterView): EncounterView => ({ ...guest, approach: { ...baited(guest).approach!, rings: [makeRing(60, { opens: 0, perfect: 20, good: 40 })] } })

function open(here: EncounterView | null, patch: Partial<GachaState> = {}, who = player) {
  current = makeGlade(here, patch)
  // Whoever is here has been seen before
  if (here) markSeen(here)
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }),
    'GET player': () => ({ body: who }),
    'GET roster/c1': () => ({ body: creature }),
    'GET gacha': () => ({ body: current }),
    'GET gacha/odds': () => ({ body: odds }),
    'GET gacha/visitors': () => ({ body: visitors }),
    'POST gacha/draw': () => replyOf(drawn),
    'POST gacha/approach': () => replyOf(laid),
    'POST gacha/offer': () => replyOf(answer),
  })
  return { calls, posts: (path: string) => calls.filter(({ key }) => key === `POST gacha/${path}`) }
}
const rested = () => waitFor(() => expect(document.querySelector('.glade-foot')?.getAttribute('data-ready')).toBe('true'), { timeout: 3000 })
const skipSearch = async () => fireEvent.click(await screen.findByTestId('skip-search'))
const press = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const key = (name: string) => fireEvent.keyDown(document.body, { key: name })
const card = () => screen.getByTestId('encounter-card').textContent
const LONG = { timeout: 6000 }

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  drawn = laid = answer = undefined
  visitors = { visitors: [], tally: [], total: 0, page: 1, pageCount: 1 }
  odds = makeOdds()
})

describe('the sound of a place', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([['glade', 'harbor', 'catching'], ['stair', 'stair', 'stair']] as const)('%s has its own song, and its sounds are ready', async (place, track, part) => {
    const sounds = listen()
    open(null, { place, places: [makePlace(place)] })
    renderApp('/encounter')
    await screen.findByTestId('draw-next')
    await waitFor(() => expect(sounds.tracks.at(-1)).toBe(track))
    expect(sounds.parts).toEqual(expect.arrayContaining(['catching', part]))
  })
})

describe('a search', () => {
  it('says nothing about guest, purse or lanterns before the guest is there', async () => {
    open(null)
    drawn = makeGlade(makeGuest(7), { pity: { drawsSinceRare: 0, guaranteedAt: 30, rareTier: 6, chance: 6 }, balances: { ...player.balances, draw: 3 } })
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
    const { posts } = open(null)
    drawn = makeGlade(makeGuest(1))
    renderApp('/encounter')
    const search = await screen.findByTestId('draw-next')
    for (let i = 0; i < 6; i++) fireEvent.click(search)
    key('r')
    await screen.findByTestId('encounter-card')
    await rested()
    expect(posts('draw').map(({ body }) => body)).toEqual([{ currentEncounterId: null }])
  })

  it('tells what went wrong and lets the player try again', async () => {
    const { posts } = open(null)
    drawn = failure('internal', 'The glade is asleep')
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect((await screen.findByRole('alert')).textContent).toContain('The glade is asleep')
    await rested()
    drawn = makeGlade(makeGuest(1))
    press('draw-next')
    await screen.findByTestId('encounter-card')
    expect(posts('draw')).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the guest who came although the answer was lost', async () => {
    const { posts } = open(null)
    drawn = failure('internal', 'Lost on the way')
    renderApp('/encounter')
    const search = await screen.findByTestId('draw-next')
    current = makeGlade(makeGuest(2))
    fireEvent.click(search)
    expect((await screen.findByTestId('encounter-card')).textContent).toContain('Testkin 2')
    expect(posts('draw')).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('names rarity, meeting, trail and tide in words', async () => {
    open(makeGuest(6, { trail: true, favoured: true }))
    renderApp('/encounter')
    await screen.findByTestId('encounter-card')
    for (const words of ['Rare', 'Tier 6', 'New kind', 'It came back', "Today's tide", 'Playful']) expect(card()).toContain(words)
  })
})

describe('scattered bait', () => {
  it('calls without a search and says which bait it was', async () => {
    const { posts } = open(null, { balances: { ...player.balances, draw: 0 } })
    drawn = makeGlade(makeGuest(2))
    renderApp('/encounter')
    expect(await screen.findByTestId<HTMLButtonElement>('draw-next')).toHaveProperty('disabled', true)
    press('lure-shell')
    await screen.findByTestId('encounter-card')
    expect(posts('draw').map(({ body }) => body)).toEqual([{ currentEncounterId: null, lure: 'shell' }])
  })

  it('is closed to those who have too little of it, by hand and by key', async () => {
    const { posts } = open(null)
    renderApp('/encounter')
    const pearl = await screen.findByTestId<HTMLButtonElement>('lure-pearl')
    expect(pearl.disabled).toBe(true)
    expect(pearl.textContent).toContain('You have 1')
    key('3')
    expect(posts('draw')).toHaveLength(0)
  })

  it('can be chosen while somebody common stands there, and be thought over', async () => {
    const { posts } = open(makeGuest(3, { meeting: 'known' }))
    drawn = makeGlade(makeGuest(2))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('scatter'))
    press('stay')
    expect(screen.getByTestId('bait-reed')).toBeTruthy()
    press('scatter')
    press('lure-reed')
    await waitFor(() => expect(posts('draw')).toHaveLength(1))
    expect(posts('draw')[0]!.body).toEqual({ currentEncounterId: 'guest-3', lure: 'reed' })
  })
})

describe('what the glade knows today', () => {
  it('names the tide, those who got away and what opens next', async () => {
    open(null, { trails: [{ species: makeGuest(6).species, escapes: 2, leadsTo: ['glade'] }], standing: { kinds: 2, tier: 5, next: { tier: 6, at: 6 }, newcomer: 1 } })
    renderApp('/encounter')
    const notice = await screen.findByTestId('notice')
    expect(notice.textContent).toContain('ember')
    expect(within(notice).getByRole('img', { name: 'Testkin 6, got away 2 times' })).toBeTruthy()
    expect(notice.textContent).toContain('2 kinds befriended')
    expect(screen.getByTestId('newcomer').textContent).toContain('one more kind')
    // Nobody rare can come yet, so nothing is promised
    expect(screen.getByTestId('pity-count').textContent).toContain('Tier 6+ comes from 6 kinds befriended')
    // And said once is enough
    expect(notice.textContent).not.toContain('come from')
  })

  it('says where a trail leads when nobody comes back here', async () => {
    open(null, { place: 'stair', places: [makePlace(), makePlace('stair', { name: 'The Sunken Stair' })], trails: [{ species: makeGuest(6).species, escapes: 1, leadsTo: ['glade'] }] })
    renderApp('/encounter')
    expect((await screen.findByTestId('trails')).textContent).toContain('None leads here. Listen at the Reed Hollow.')
  })

  it('tells what comes after the first of the rare', async () => {
    open(null, { standing: { kinds: 9, tier: 6, next: { tier: 7, at: 12 }, newcomer: 0 } })
    renderApp('/encounter')
    expect((await screen.findByTestId('notice')).textContent).toContain('Legendary ones come from 12')
  })
})

describe('letting somebody go', () => {
  it('takes a clear yes when they are rare', async () => {
    const { posts } = open(makeGuest(7))
    drawn = makeGlade(makeGuest(2))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect(screen.getByRole('alertdialog').textContent).toContain('Let Testkin 7 go?')
    // The second half of a double click
    press('let-go')
    expect(posts('draw')).toHaveLength(0)
    press('stay')
    expect(screen.getByTestId('bait-reed')).toBeTruthy()

    press('draw-next')
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('let-go').disabled).toBe(false))
    press('let-go')
    await waitFor(() => expect(posts('draw')).toHaveLength(1))
  })

  it.each([[{ meeting: 'new' }, true], [{ meeting: 'known', trail: true }, true], [{ meeting: 'known' }, false], [{ meeting: 'crew' }, false]] as const)('asks for %o: %s', async (patch, asks) => {
    const { posts } = open(makeGuest(3, patch))
    drawn = makeGlade(makeGuest(2))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect(screen.queryByRole('alertdialog') !== null).toBe(asks)
    if (!asks) await waitFor(() => expect(posts('draw')).toHaveLength(1))
  })

  it('is taken back with Escape, without leaving the page', async () => {
    open(makeGuest(7))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    expect(document.activeElement).toBe(screen.getByTestId('stay'))
    key('Escape')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByTestId('screen-encounter')).toBeTruthy()
  })
})

describe('choosing a bait', () => {
  it('shows the whole range, what is left and one honest advice', async () => {
    open(makeGuest(3))
    renderApp('/encounter')
    const shell = await screen.findByTestId('bait-shell')
    expect(shell.textContent).toContain('25% to')
    expect(shell.textContent).toContain('62.5%')
    expect(shell.textContent).toContain('x3')
    expect(shell.getAttribute('data-advised')).toBe('true')
    expect(document.querySelectorAll('[data-advised]')).toHaveLength(1)
    expect(await screen.findByRole('button', { name: /^Pearl Charm, chance from 56% to 80%, 1 left\. Forgives/ })).toBeTruthy()
  })

  it('says what the chance is made of, in short and in full', async () => {
    open(makeGuest(6, { parts: [{ id: 'base', name: 'This kind', factor: 1 }, { id: 'trust', name: 'Trust from earlier attempts', factor: 1.5 }, { id: 'newcomer', name: "Newcomer's luck: 60% at least, up to 90% with good touches", factor: 1 }] }))
    renderApp('/encounter')
    const recipe = await screen.findByTestId('recipe')
    expect(recipe.textContent).toContain('20% kind')
    expect(recipe.textContent).toContain('x1.5 trust')
    expect(recipe.textContent).toContain("newcomer's luck")
    key('i')
    const sheet = await screen.findByTestId('recipe-sheet')
    for (const words of ['Trust from earlier attempts', 'x1 to x2.5', '25% to 62.5%', 'up to 90% with good touches', 'Never more than 95%']) expect(sheet.textContent).toContain(words)
  })

  it('never offers what is not in the purse', async () => {
    const { posts } = open(makeGuest(3))
    renderApp('/encounter')
    expect((await screen.findByTestId<HTMLButtonElement>('bait-moon')).disabled).toBe(true)
    key('4')
    expect(posts('approach')).toHaveLength(0)
  })
})

describe('an approach', () => {
  it('leads from the bait over the rings to an answer', async () => {
    const guest = makeGuest(3)
    const { posts } = open(guest)
    laid = makeGlade(quickly(guest))
    answer = makeAnswer(false, makeGlade(refusedOnce(guest)))
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('bait-reed'))
    fireEvent.click(screen.getByTestId('bait-shell'))
    const stage = await screen.findByTestId('approach-stage')
    expect(document.activeElement).toBe(stage)
    expect(screen.queryByTestId('encounter-card')).toBeNull()
    expect(screen.getByRole('meter', { name: 'Chance that it stays' }).getAttribute('aria-valuetext')).toBe('20%, Wary')

    const result = await screen.findByTestId('throw-result', undefined, LONG)
    expect(result.getAttribute('data-caught')).toBe('false')
    expect(result.textContent).toContain('You were at 40%')
    expect(result.textContent).toContain('up to 50%, now 55%')
    expect(screen.getByTestId('bait-reed').textContent).toContain('55%')
    expect(screen.getByTestId('tries').textContent).toContain('3 tries left')
    expect(posts('approach').map(({ body }) => body)).toEqual([{ encounterId: 'guest-3', charm: 'reed', refusals: 0 }])
    expect(posts('offer').map(({ body }) => body)).toEqual([{ encounterId: 'guest-3', refusals: 0, touches: [] }])
  })

  it('that was left keeps its bait and goes on', async () => {
    const guest = quickly(makeGuest(3))
    const { posts } = open(guest)
    answer = makeAnswer(true, makeGlade(null), { creature })
    renderApp('/encounter')
    expect((await screen.findByTestId('bait-out')).textContent).toContain('Your Reed Charm is still out')
    // Nothing else can be started meanwhile
    expect(screen.queryByTestId('draw-next')).toBeNull()
    key('r')
    press('go-on')
    await screen.findByTestId('approach-stage')
    await screen.findByTestId('throw-result', undefined, LONG)
    expect([posts('approach').length, posts('draw').length, posts('offer').length]).toEqual([0, 0, 1])
  })

  it('asks once more when the answer got lost', async () => {
    const guest = quickly(makeGuest(3))
    const { posts } = open(guest)
    answer = failure('internal', 'Lost on the way')
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('go-on'))
    const again = await screen.findByTestId('ask-again', undefined, LONG)
    await rested()
    answer = makeAnswer(true, makeGlade(null), { creature })
    fireEvent.click(again)
    expect((await screen.findByTestId('throw-result', undefined, LONG)).getAttribute('data-caught')).toBe('true')
    expect(posts('offer')).toHaveLength(2)
  })

  it('needs no rings with a moon', async () => {
    const guest = makeGuest(2)
    const { posts } = open(guest, { balances: { ...player.balances, moon: 1 } })
    laid = makeGlade(baited(guest, 'moon'))
    answer = makeAnswer(true, makeGlade(null), { creature, chance: 100 })
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('bait-moon'))
    await screen.findByTestId('throw-result', undefined, LONG)
    expect(screen.queryByTestId('approach-stage')).toBeNull()
    expect(posts('offer')[0]!.body).toMatchObject({ touches: [] })
  })
})

describe('a known face', () => {
  it('can be left to the lead, with one tap and no rings', async () => {
    const guest = makeGuest(3, { meeting: 'crew' })
    const { posts } = open(guest)
    laid = makeGlade(baited(guest, 'shell'))
    answer = makeAnswer(true, makeGlade(null), { creature })
    renderApp('/encounter')
    const button = await screen.findByTestId('entrust')
    await waitFor(() => expect(button.textContent).toContain('Let Testkin do it'))
    // Every ring Good: 20 x 1.25 x 1.75
    await waitFor(() => expect(button.textContent).toContain('Shell, 43.8%'))
    key('f')
    await screen.findByTestId('throw-result', undefined, LONG)
    expect(posts('approach')[0]!.body).toMatchObject({ charm: 'shell' })
    expect(posts('offer').map(({ body }) => body)).toEqual([{ encounterId: 'guest-3', refusals: 0, touches: null }])
  })

  it('is the only one the lead can speak to', async () => {
    const { posts } = open(makeGuest(3, { meeting: 'known' }))
    renderApp('/encounter')
    await screen.findByTestId('bait-reed')
    expect(screen.queryByTestId('entrust')).toBeNull()
    key('f')
    expect(posts('approach')).toHaveLength(0)
  })
})

// The touches were sent already, so the answer comes by itself
let heard: ReturnType<typeof open>
async function hear(guest: EncounterView, result: OfferResult) {
  const waiting = baited(guest)
  markOffer({ guest: waiting, charm: 'reed', touches: [700, 1500] })
  answer = result
  heard = open(waiting)
  renderApp('/encounter')
  return screen.findByTestId('throw-result', undefined, LONG)
}

describe('an answer', () => {
  it('welcomes a new friend with everything about it', async () => {
    const result = await hear(makeGuest(3), makeAnswer(true, makeGlade(null), { creature }))
    for (const words of ['Testkin 3 is coming with you', 'Uncommon', 'ember', 'Combat', 'Playful', 'Nova', 'The first of its kind', 'left glove', 'It said yes at 40%']) expect(result.textContent).toContain(words)
    expect(within(result).getByRole('img', { name: 'Tier 3 of 8' }).children).toHaveLength(3)
    // Stars tell how far it has grown, and nothing else
    expect(within(result).queryByRole('img', { name: /stars/ })).toBeNull()
    expect(result.querySelector('[class*="star"]')).toBeNull()
    expect(within(result).getByRole('link', { name: /See/ }).getAttribute('href')).toBe('/collection/c1')
    expect(within(result).getByRole('link', { name: 'Its page in the Almanac' }).getAttribute('href')).toMatch(/^\/almanac\/\d+$/)
  })

  it('is played first, and one press ends the scene', async () => {
    markOffer({ guest: baited(makeGuest(8)), charm: 'reed', touches: [] })
    answer = makeAnswer(true, makeGlade(null), { creature })
    open(baited(makeGuest(8)))
    renderApp('/encounter')
    // Once for its thoughts, once for its joining
    fireEvent.click(await screen.findByTestId('skip-answer', undefined, LONG))
    await waitFor(() => expect(screen.queryByTestId('skip-answer')).toBeNull())
    expect(screen.queryByTestId('throw-result')).toBeNull()
    expect(document.body.textContent).not.toContain('is coming with you')
    fireEvent.click(await screen.findByTestId('skip-answer', undefined, LONG))
    expect((await screen.findByTestId('throw-result')).textContent).toContain('Testkin 8')
  })

  it('says little about a common kind everybody knows', async () => {
    const result = await hear(makeGuest(1, { meeting: 'crew' }), makeAnswer(true, makeGlade(null), { creature, duplicate: makeDuplicate({ starGained: true }) }))
    expect(result.textContent).not.toContain('Nova')
    expect(within(result).queryByRole('link', { name: 'Its page in the Almanac' })).toBeNull()
  })

  it.each([
    [{ starGained: true }, 'gained a star'],
    [{ shards: 20 }, '20 shards'],
  ])('says what a second of its kind brings: %o', async (duplicate, words) => {
    await hear(makeGuest(3, { meeting: 'crew' }), makeAnswer(true, makeGlade(null), { creature, duplicate: makeDuplicate(duplicate) }))
    expect(screen.getByTestId('duplicate-result').textContent).toContain(words)
  })

  it('consoles when the guest left for good', async () => {
    const result = await hear(makeGuest(4, { refusals: 3 }), makeAnswer(false, makeGlade(null), { escaped: true, chance: 38, consolation: { dust: 10 } }))
    for (const words of ['Testkin 4 went on its way', 'stopped once', 'You were at 38%', 'You will meet again', '10 Dust']) expect(result.textContent).toContain(words)
    await rested()
    expect(screen.getByTestId<HTMLButtonElement>('draw-next').disabled).toBe(false)
    expect(screen.queryByTestId('encounter-card')).toBeNull()
  })

  it.each([
    ['joined', makeAnswer(true, makeGlade(null), { creature })],
    ['left', makeAnswer(false, makeGlade(null), { escaped: true, chance: 38, consolation: { dust: 10 } })],
  ])('leads back to the quiet hollow once somebody %s', async (_, answered) => {
    await hear(makeGuest(4, { refusals: 3 }), answered)
    await rested()
    press('look-around')
    await waitFor(() => expect(screen.queryByTestId('throw-result')).toBeNull())
    expect(screen.getByTestId('open-travel').closest('[data-away="true"]')).toBeNull()
    expect(heard.posts('draw')).toHaveLength(0)
  })

  it('leads to the next guest of an old party', async () => {
    await hear(makeGuest(3), makeAnswer(true, makeGlade(makeGuest(2)), { creature }))
    await rested()
    press('next-guest')
    await waitFor(() => expect(card()).toContain('Testkin 2'))
  })

  it('never sends the next guest away unseen, whatever key is pressed', async () => {
    await hear(makeGuest(3), makeAnswer(true, makeGlade(makeGuest(7)), { creature }))
    await rested()
    expect(screen.queryByTestId('scatter')).toBeNull()
    key('b')
    key('2')
    key('r')
    await waitFor(() => expect(card()).toContain('Testkin 7'))
    expect(heard.posts('draw')).toHaveLength(0)
  })

  it('warns before the last try', async () => {
    await hear(makeGuest(4, { refusals: 2 }), makeAnswer(false, makeGlade(refusedOnce(makeGuest(4, { refusals: 2 })))))
    expect(screen.getByTestId('tries').textContent).toContain('Last try')
  })
})

describe('leaving the page', () => {
  it('during a search shows the guest on return, paid once', async () => {
    const { posts } = open(null)
    drawn = makeGlade(makeGuest(2))
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('draw-next'))
    await act(() => router.navigate('/settings'))
    await screen.findByTestId('screen-settings')
    await act(() => router.navigate('/encounter'))
    expect((await screen.findByTestId('encounter-card')).textContent).toContain('Testkin 2')
    expect(posts('draw')).toHaveLength(1)
  })

  it('in the middle of the rings keeps the bait', async () => {
    const guest = makeGuest(3)
    const { posts } = open(guest)
    laid = current = makeGlade(baited(guest))
    const { router } = renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('go-on'))
    await screen.findByTestId('approach-stage')
    await act(() => router.navigate('/settings'))
    await screen.findByTestId('screen-settings')
    await act(() => router.navigate('/encounter'))
    expect(await screen.findByTestId('bait-out')).toBeTruthy()
    expect(posts('offer')).toHaveLength(0)
  })
})

it('sends the touches of a finished approach, even when somebody walks out on it', async () => {
  const guest = quickly(makeGuest(3))
  const { posts } = open(guest)
  answer = makeAnswer(false, makeGlade(refusedOnce(guest)))
  const { router } = renderApp('/encounter')
  fireEvent.click(await screen.findByTestId('go-on'))
  await waitFor(() => expect(screen.getByTestId('approach-marks').querySelector('[data-verdict]')).toBeTruthy(), LONG)
  await act(() => router.navigate('/settings'))
  await screen.findByTestId('screen-settings')
  expect(posts('offer')).toHaveLength(0)
  await act(() => router.navigate('/encounter'))
  expect((await screen.findByTestId('throw-result', undefined, LONG)).getAttribute('data-caught')).toBe('false')
  expect(posts('offer')).toHaveLength(1)
})

describe('the book of the glade', () => {
  it('opens from the keyboard and closes again', async () => {
    open(makeGuest(3))
    renderApp('/encounter')
    await screen.findByTestId('bait-reed')
    key('o')
    expect(await screen.findByTestId('odds-sheet')).toBeTruthy()
    key('Escape')
    await waitFor(() => expect(screen.queryByTestId('odds-sheet')).toBeNull())
  })

  it('says who comes, with what is still closed', async () => {
    open(null)
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('open-odds'))
    const row = (await screen.findByText('Legendary')).closest('tr')!
    expect(row.textContent).toContain('from 14 kinds')
    expect(row.getAttribute('data-closed')).toBe('true')
    const sheet = screen.getByTestId('odds-sheet').textContent
    for (const words of ['From search 15', 'search 30 is certain', 'Right now it is 6%', '20% of all searches follow a trail', '2 times as often today', '3 Shell Charms: more of tiers 3 to 5, fewer rare ones (62% instead of 45%)']) expect(sheet).toContain(words)
  })

  it('says who stays, from least to best and with every rule', async () => {
    open(null)
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('open-odds'))
    fireEvent.click(await screen.findByTestId('glade-book-tab-stay'))
    const sheet = screen.getByTestId('odds-sheet')
    await waitFor(() => expect(sheet.textContent).toContain('12% x1.6 x2.5 x1.25 = 60%'))
    const cells = within(sheet).getAllByRole('row').at(-1)!.textContent
    for (const words of ['15% to 37.5%', '33.6% to 48%', '100%']) expect(cells).toContain(words)
    for (const words of ['Each refusal adds 25%', 'adds 1%, up to 30%', 'adds 10%', 'no chance is below 60%', 'above 95%']) expect(sheet.textContent).toContain(words)
  })

  it('remembers who got away', async () => {
    visitors = { visitors: [{ id: 'v1', species: makeGuest(6).species, fate: 'escaped', refusals: 3, cameAt: '2026-01-01T00:00:00Z' }], tally: [], total: 1, page: 1, pageCount: 1 }
    open(null)
    renderApp('/encounter')
    fireEvent.click(await screen.findByTestId('open-visitors'))
    expect((await screen.findByTestId('visitors')).textContent).toContain('Got away, left a trail')
  })
})

describe('before the guide has opened the Almanac and the Journal', () => {
  const newcomer = learner(['cove', 'care', 'harbour', 'adventure', 'encounter', 'collection'])

  it('asks for neither', async () => {
    const { calls } = open(null, { balances: { ...player.balances, draw: 0, reed: 0, shell: 0, pearl: 0 } }, newcomer)
    renderApp('/encounter')
    expect((await screen.findByRole('link', { name: 'Fights pay in searches' })).getAttribute('href')).toBe('/adventure')
    key('o')
    expect(await screen.findByTestId('odds-sheet')).toBeTruthy()
    expect(screen.queryByRole('columnheader', { name: 'Who' })).toBeNull()
    expect(calls.filter(({ key: path }) => /almanac|journal/.test(path))).toEqual([])
  })

  it('does not send a new friend there', async () => {
    const guest = baited(makeGuest(3))
    markOffer({ guest, charm: 'reed', touches: [] })
    open(guest, {}, newcomer)
    answer = makeAnswer(true, makeGlade(null), { creature })
    renderApp('/encounter')
    const links = within(await screen.findByTestId('throw-result', undefined, LONG)).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/collection/c1'])
  })
})

describe('the first friend', () => {
  const OPEN: Feature[] = ['cove', 'starter', 'care', 'harbour', 'adventure', 'encounter', 'collection']
  // No ring for practice, it would wait for a touch
  const alone = { kinds: 1, tier: 5, next: { tier: 6, at: 6 }, newcomer: 0 } as const
  const asked = learner(OPEN, { id: 'company', task: 'Befriend another driftkin', to: '/encounter', progress: 1, target: 2 })
  const joined = learner([...OPEN, 'captain'], { id: 'word', task: 'Say the word', to: '/practice/captain' })
  const met = () => localStorage.setItem('hollowtide.guide.p1', JSON.stringify({ seen: OPEN.slice(0, 6), visited: OPEN, hints: ['draw', 'charm'], offered: OPEN, told: 'company', folded: false, goodbye: false }))
  const GUIDE = ['guide-card', 'guide-token', 'news-card', 'coach-mark', 'lesson-offer']
  const guideParts = () => GUIDE.filter((part) => screen.queryByTestId(part))

  // Everything the guide says or shows from now on
  function listen() {
    const said = new Set<string>()
    const watch = new MutationObserver(() => said.add([...guideParts(), screen.queryByTestId('guide-voice')?.textContent].join(' ').trim()))
    watch.observe(document.body, { subtree: true, childList: true, characterData: true })
    return () => {
      watch.disconnect()
      return [...said].filter(Boolean)
    }
  }

  function throwBait(result: OfferResult, before = asked) {
    const guest = makeGuest(3)
    met()
    markSeen(guest)
    current = makeGlade(guest, { standing: alone })
    let who = before
    const calls = mockApi({
      ...signedInHandlers,
      'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }),
      'GET player': () => ({ body: who }),
      'GET gacha': () => ({ body: current }),
      'GET gacha/odds': () => ({ body: odds }),
      'POST gacha/draw': () => replyOf(drawn),
      'POST gacha/approach': () => ({ body: makeGlade(quickly(guest), { standing: alone }) }),
      'POST gacha/offer': () => { if (result.caught) who = joined; return { body: result } },
    })
    const since = (path: string) => calls.slice(calls.findIndex((call) => call.key === path) + 1).map((call) => call.key)
    return { isOffered: () => calls.some((call) => call.key === 'POST gacha/offer'), afterOffer: () => since('POST gacha/offer') }
  }

  it('is a surprise: no card, no news and no voice until the result has been left', async () => {
    const { isOffered, afterOffer } = throwBait(makeAnswer(true, makeGlade(null, { standing: { ...alone, kinds: 2 } }), { creature }))
    renderApp('/encounter')
    expect((await screen.findByTestId('guide-token')).textContent).toContain('Befriend another driftkin')
    await rested()
    press('bait-reed')
    const told = listen()
    await waitFor(() => expect(isOffered()).toBe(true), LONG)
    await screen.findByText('Testkin 3 is thinking about it')
    // Whoever walks away now learns nothing at the harbour
    expect(afterOffer()).not.toContain('GET player')
    await screen.findByTestId('throw-result', undefined, LONG)
    await waitFor(() => expect(afterOffer()).toContain('GET player'))
    await rested()
    expect(told()).toEqual([])
    expect(guideParts()).toEqual([])

    drawn = makeGlade(makeGuest(2), { standing: { ...alone, kinds: 2 } })
    press('draw-next')
    expect((await screen.findByTestId('guide-token')).dataset.new).toBe('true')
    expect(screen.queryByTestId('news-card')).toBeNull()
  })

  it('stays a surprise after a reload', async () => {
    const guest = makeGuest(3)
    markOffer({ guest: baited(guest), charm: 'reed', touches: [] })
    throwBait(makeAnswer(true, makeGlade(null, { standing: { ...alone, kinds: 2 } }), { creature }), joined)
    current = makeGlade(baited(guest), { standing: alone })
    const told = listen()
    renderApp('/encounter')
    await screen.findByTestId('throw-result', undefined, LONG)
    await rested()
    expect(told()).toEqual([])
  })

  it('has its news told once the player walks away', async () => {
    const guest = makeGuest(3)
    markOffer({ guest: baited(guest), charm: 'reed', touches: [] })
    throwBait(makeAnswer(true, makeGlade(null, { standing: { ...alone, kinds: 2 } }), { creature }))
    current = makeGlade(baited(guest), { standing: alone })
    const { router } = renderApp('/encounter')
    await screen.findByTestId('throw-result', undefined, LONG)
    await rested()
    expect(guideParts()).toEqual([])
    await act(() => router.navigate('/settings'))
    expect((await screen.findByTestId('news-card')).textContent).toContain('Collection')
    press('news-later')
    expect((await screen.findByTestId('guide-card')).textContent).toContain('Say the word')
  })

  const FACTS = ['pity-count', 'open-odds', 'open-visitors', 'notice']
  it.each([[1, []], [2, FACTS], [4, [...FACTS, 'lure-reed']]])('finds more on the page with every friend: %i kinds', async (kinds, parts) => {
    met()
    open(null, { standing: { ...alone, kinds } }, asked)
    renderApp('/encounter')
    await screen.findByTestId('draw-next')
    expect([...FACTS, 'lure-reed'].filter((part) => screen.queryByTestId(part))).toEqual(parts)
    key('o')
    expect(screen.queryByTestId('odds-sheet') !== null).toBe(parts.length > 0)
  })
})
