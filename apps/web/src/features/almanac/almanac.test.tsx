import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AlmanacPage } from '@hollowtide/contracts'
import { mockApi, signedInHandlers, species } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { familyAt } from '../roster/testing'
import { branch, known, makePage, makeView } from './testing'

const view = makeView()
const [, cinderkid, slagbuck, stranger] = view.entries

function open(path: string, pages: AlmanacPage[] = []) {
  const calls = mockApi({
    ...signedInHandlers,
    'GET almanac': () => ({ body: view }),
    ...Object.fromEntries(view.entries.map((one) => [`GET almanac/${one.id}`, () => ({ body: makePage(one) })])),
    ...Object.fromEntries(pages.map((page) => [`GET almanac/${page.entry.id}`, () => ({ body: page })])),
    'POST almanac/milestones': () => ({ body: { almanac: { ...view, milestones: [{ ...view.milestones[0], state: 'claimed' }, view.milestones[1]] }, balances: { draw: 7 } } }),
  })
  return { ...renderApp(path), calls }
}

const entries = () => screen.queryAllByTestId('almanac-entry')
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key })

describe('the book', () => {
  it('turns chapters with the ribbons, their arrows and Q and E', async () => {
    const { router } = open('/almanac')
    expect((await screen.findByTestId('almanac-count')).textContent).toContain('11 of 70 befriended')

    fireEvent.click(screen.getByTestId('almanac-ember'))
    await waitFor(() => expect(screen.getByTestId('almanac-ember').getAttribute('aria-selected')).toBe('true'))
    expect(router.state.location.search).toBe('?page=ember')

    fireEvent.keyDown(screen.getByTestId('almanac-ember'), { key: 'ArrowLeft' })
    await waitFor(() => expect(router.state.location.search).toBe('?page=tide'))
    expect(document.activeElement).toBe(screen.getByTestId('almanac-tide'))

    press('q')
    press('q')
    await waitFor(() => expect(router.state.location.pathname + router.state.location.search).toBe('/almanac'))
  })

  it('stands a family together, keeps strangers nameless and hidden forms out', async () => {
    open('/almanac?page=ember')
    await screen.findAllByTestId('almanac-entry')
    expect(entries().map((one) => one.dataset.state)).toEqual(['befriended', 'met', 'unknown'])
    expect(entries()[2]?.textContent).toContain('Rumour 2203')
    expect(screen.getByTestId('almanac-torn').textContent).toContain('Rumour 2207')
    expect(screen.getByTestId('chapter-count').textContent).toContain('2 of 3 met')
  })

  it('pays a milestone once', async () => {
    const { calls } = open('/almanac')
    fireEvent.click(await screen.findByTestId('almanac-milestone-10'))
    await waitFor(() => expect(screen.queryByTestId('almanac-milestone-10')).toBeNull())
    expect(calls.find(({ key }) => key === 'POST almanac/milestones')?.body).toEqual({ at: 10 })
    expect(screen.queryByTestId('almanac-milestone-25')).toBeNull()
  })
})

describe('the index', () => {
  it('keeps the filters in the address and on the way back', async () => {
    const { router } = open('/almanac?page=index&chapter=ember')
    await screen.findAllByTestId('almanac-entry')
    expect(entries()).toHaveLength(3)

    fireEvent.change(screen.getByTestId('almanac-find'), { target: { value: 'slag' } })
    await waitFor(() => expect(entries()).toHaveLength(1))
    expect(router.state.location.search).toBe('?page=index&find=slag&chapter=ember')

    fireEvent.click(entries()[0]!)
    expect((await screen.findByTestId('almanac-name')).textContent).toContain('Slagbuck')
    expect(screen.getByTestId('nav-back').getAttribute('href')).toBe('/almanac?page=index&find=slag&chapter=ember')
    await act(() => router.navigate(-1))
    expect((await screen.findByTestId('almanac-find') as HTMLInputElement).value).toBe('slag')
  })

  it('says so when nobody fits', async () => {
    open('/almanac?page=index&find=nobody')
    expect((await screen.findByTestId('almanac-found')).textContent).toContain('0 entries')
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    await waitFor(() => expect(entries()).toHaveLength(5))
  })
})

describe('a page of the book', () => {
  it('gives a stranger a rumour and a way to open the page', async () => {
    open('/almanac/2203', [makePage(stranger!)])
    expect((await screen.findByTestId('almanac-stuck')).textContent).toContain('Meet it')
    expect(screen.getByTestId('almanac-name').textContent).toContain('Not met yet')
    expect(screen.getByTestId('almanac-rumour').textContent).toContain('Rumour 2203')
    expect(screen.queryByTestId('almanac-abilities')).toBeNull()
    expect(screen.queryByTestId('almanac-visit')).toBeNull()
  })

  it('shows what is known, seals the rest and leads to the player\'s own', async () => {
    const slam = { slot: 'element', name: 'Kiln Slam', description: 'A 140% hit', element: 'ember', target: 'enemy', cooldown: 2 } as const
    open('/almanac/2201', [makePage(cinderkid!, {
      size: '0.5 m, 6 kg', origin: 'It came out of an oven.', nature: 'Stubborn.', creatureId: 'c1',
      secrets: [{ hint: 'Look under the horns.', text: 'There is a biscuit.', opensAt: 3 }, { hint: 'Ask it twice.', text: null, opensAt: 4 }],
      skills: [{ ...slam, facts: [] }], trait: { name: 'Fever', description: 'Fights harder.' }, passive: { name: 'Critical', description: 'Hits harder.' },
      family: [branch(2201, null, { current: true, state: 'befriended', species }), branch(2202, 2201, { state: 'met', species: slagbuck!.species }), branch(2203, 2202, { whisper: 'It gets louder.' })],
    })])
    expect((await screen.findByTestId('almanac-abilities')).textContent).toContain('Kiln Slam')
    const [opened, sealed] = screen.getAllByTestId('almanac-secret')
    expect(opened!.textContent).toContain('There is a biscuit.')
    expect(sealed!.textContent).toContain('Kindred')
    await waitFor(() => expect(opened!.getAttribute('data-state')).toBe('breaking'))
    expect(sealed!.getAttribute('data-state')).toBe('locked')
    expect(screen.getByTestId('almanac-visit').getAttribute('href')).toBe('/collection/c1')
    expect(within(screen.getByTestId('almanac-family')).getAllByRole('link')).toHaveLength(1)
    expect(screen.getByText('It gets louder.')).toBeTruthy()
  })

  it('keeps the last page for the Soulbound, and out of the way of wardens', async () => {
    const { router } = open('/almanac/2201', [
      makePage(cinderkid!, { bondPage: { hint: 'Written in pencil.', text: null } }),
      makePage(slagbuck!, { bondPage: { hint: 'Folded twice.', text: 'It was looking for the best stick.' } }),
    ])
    const shut = (await screen.findByTestId('almanac-last-page')).textContent
    expect(shut).toContain('Written in pencil.')
    expect(shut).toContain('Soulbound')
    expect(screen.getByTestId('almanac-knowledge').textContent).toContain('Your knowledge of it')
    await act(() => router.navigate('/almanac/2202'))
    expect(await screen.findByText('It was looking for the best stick.')).toBeTruthy()
    await act(() => router.navigate('/almanac/2203'))
    await waitFor(() => expect(screen.getByTestId('almanac-name').textContent).toContain('Not met yet'))
    expect(screen.queryByTestId('almanac-last-page')).toBeNull()
  })

  it('turns to the next page, past forms nobody has heard of', async () => {
    const { router } = open('/almanac/2202')
    expect((await screen.findByTestId('almanac-name')).textContent).toContain('Slagbuck')
    press('e')
    press('e')
    await waitFor(() => expect(router.state.location.pathname).toBe('/almanac/3101'))
    expect((await screen.findByTestId('almanac-next') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('almanac-previous'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/almanac/2203'))
    expect(screen.getByTestId('nav-back').getAttribute('href')).toBe('/almanac?page=ember')
  })
})

describe('where to find it, and how well its family is known', () => {
  it('names the hollows and shows the ladder', async () => {
    open('/almanac/2201', [makePage(cinderkid!, { found: { places: [{ id: 'glade', name: 'Lantern Glade' }], text: 'It comes to the lanterns when nobody hurries.' }, mastery: familyAt(7, 2, 'Cinderkid') })])
    const found = within(await screen.findByTestId('almanac-found'))
    expect(found.getByText('Lantern Glade')).toBeTruthy()
    const family = within(screen.getByTestId('almanac-mastery'))
    expect(family.getByTestId('family-echoes').textContent).toBe('2')
    expect(family.getByText('Second Nature')).toBeTruthy()
  })

  it('says so when it is never drawn, without a list', async () => {
    open('/almanac/2201', [makePage(cinderkid!, { found: { places: [], text: 'Nobody has ever met it in a hollow. It has to be raised.' } })])
    const found = within(await screen.findByTestId('almanac-found'))
    expect(found.getByText(/has to be raised/)).toBeTruthy()
    expect(found.queryByRole('list')).toBeNull()
    expect(found.queryByRole('link')).toBeNull()
    expect(screen.queryByTestId('almanac-mastery')).toBeNull()
  })
})

describe('a Sleeper', () => {
  const show = async (knowledge: 1 | 2) => {
    const harrowhull = known(3201, 'Harrowhull', { chapter: 'sleeper', family: 3201, state: 'met', knowledge, species: { ...species, id: 3201, name: 'Harrowhull', sprite: 'harrowhull' } })
    const page = makePage(harrowhull, { size: '31 m', knowledge: { level: knowledge, name: 'Put to sleep', next: null } })
    mockApi({ ...signedInHandlers, 'GET almanac': () => ({ body: makeView({ entries: [harrowhull] }) }), 'GET almanac/3201': () => ({ body: page }) })
    renderApp('/almanac/3201')
    return screen.findByTestId('almanac-giant')
  }

  it('lies asleep on its page, and wakes when asked', async () => {
    expect((await show(2)).dataset.asleep).toBe('true')
    expect(screen.queryByTestId('almanac-turn-around')).toBeNull()
    expect(await screen.findByText('Put to sleep')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'See it awake' }))
    expect(screen.getByTestId('almanac-giant').dataset.asleep).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: 'Let it sleep' }))
    expect(screen.getByTestId('almanac-giant').dataset.asleep).toBe('true')
  })

  it('stays awake until somebody settles it', async () => {
    expect((await show(1)).dataset.asleep).toBe('false')
    expect(screen.queryByTestId('almanac-wake')).toBeNull()
  })
})
