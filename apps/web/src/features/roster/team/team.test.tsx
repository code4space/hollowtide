import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockCrew } from '../../../test/crew'
import { renderApp } from '../../../test/renderApp'

function prepare(path = '/prepare', ...mocked: Parameters<typeof mockCrew>) {
  const mock = mockCrew(...mocked)
  renderApp(path)
  return mock
}
const tile = async (name: RegExp) => screen.findByRole('button', { name })
const pick = async (name: RegExp) => fireEvent.click(await tile(name))
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
const type = (key: string) => act(async () => { fireEvent.keyDown(document.activeElement ?? document.body, { key }) })
const preview = async () => within(await screen.findByTestId('team-preview'))
const placed = () => screen.getAllByTestId('tile-place').map((sign) => [sign.textContent, sign.closest('button, a')?.getAttribute('aria-label')?.split(',')[0]])
const team = () => placed().sort().map(([, name]) => name)

describe('choosing a team', () => {
  it('shows the place of every member on its tile, in words too', async () => {
    prepare()
    await tile(/^Ash, place 1 in your team/)
    expect(placed().sort()).toEqual([['1', 'Ash'], ['2', 'Bay'], ['3', 'Cob']])
  })

  it('warns when nobody stands in front, and finds somebody who does', async () => {
    const { asked } = prepare()
    const news = await preview()
    expect(await news.findByText('No Tanker')).toBeTruthy()
    fireEvent.click(news.getByTestId('seek-Tanker'))
    await waitFor(() => expect(asked.at(-1)?.get('role')).toBe('Tanker'))
  })

  it('asks who makes room in a full team, swaps, and takes it back', async () => {
    prepare()
    await pick(/^Dell/)
    expect((await screen.findAllByText(/Who makes room for/))[0]!.textContent).toBe('Who makes room for Dell?')
    expect(team()).toEqual(['Ash', 'Bay', 'Cob'])
    await click('berth-1')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Dell', 'Cob']))
    await click('team-undo')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Bay', 'Cob']))
    expect(screen.getByTestId('team-undo').getAttribute('aria-disabled')).toBe('true')
  })

  it('lets a twin take the place of its twin without a question', async () => {
    prepare()
    await tile(/^Ash, place 1 in/)
    await pick(/^Bay, level/)
    await waitFor(() => expect(placed().map(([place]) => place).sort()).toEqual(['1', '2', '3']))
    expect(screen.queryByText(/Who makes room/)).toBeNull()
  })

  it('suggests a team, says why, and can be taken back', async () => {
    prepare()
    await tile(/^Ash, place 1 in/)
    await click('suggest-team')
    const [note] = await screen.findAllByTestId('team-note')
    expect(note!.textContent).toBe('Brings Full Crew, and Dell stands in front.')
    expect(team()).toEqual(['Ash', 'Dell', 'Cob'])
    await click('team-undo')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Bay', 'Cob']))
  })

  it('never lets a late suggestion undo what the player did meanwhile', async () => {
    prepare()
    await tile(/^Ash, place 1 in/)
    fireEvent.click(screen.getByTestId('suggest-team'))
    fireEvent.click(screen.getByTestId('remove-a'))
    await act(() => new Promise((pass) => { setTimeout(pass, 300) }))
    expect(team()).toEqual(['Bay', 'Cob'])
    expect(screen.queryByTestId('team-note')).toBeNull()
  })

  it('works with keys alone: place, newcomer, and back', async () => {
    prepare()
    await tile(/^Ash, place 1 in/)
    await type('2')
    expect(await screen.findByText('Who takes the place of Bay?')).toBeTruthy()
    expect(document.activeElement?.getAttribute('data-testid')).toBe('pick-tile')
    await pick(/^Dell/)
    await waitFor(() => expect(placed()).toContainEqual(['2', 'Dell']))
    await type('u')
    await waitFor(() => expect(placed()).toContainEqual(['2', 'Bay']))
  })
})

describe('changing the team in the collection', () => {
  const open = async () => {
    const mock = prepare('/collection')
    await click('change-team')
    const sheet = within(await screen.findByTestId('team-sheet'))
    await sheet.findByRole('button', { name: /^Ash, place 1 in/ })
    const saved = () => mock.calls.filter(({ key }) => key === 'PUT player/loadout').map(({ body }) => body)
    return { sheet, saved }
  }

  it('uses the same places, and saves only when done', async () => {
    const { sheet, saved } = await open()
    fireEvent.click(sheet.getByRole('button', { name: /^Dell/ }))
    fireEvent.click(sheet.getByTestId('berth-0'))
    expect(await sheet.findByRole('button', { name: /^Dell, place 1 in/ })).toBeTruthy()
    expect(saved()).toEqual([])
    fireEvent.click(sheet.getByTestId('team-done'))
    await waitFor(() => expect(saved()).toEqual([{ creatureIds: ['d', 'b', 'c'] }]))
    expect(screen.queryByTestId('team-sheet')).toBeNull()
  })

  it('hears the keys of the team inside the sheet', async () => {
    const { sheet } = await open()
    sheet.getByRole('button', { name: /^Dell/ }).focus()
    fireEvent.click(sheet.getByRole('button', { name: /^Dell/ }))
    await type('3')
    expect(await sheet.findByRole('button', { name: /^Dell, place 3 in/ })).toBeTruthy()
    await type('u')
    expect(await sheet.findByRole('button', { name: /^Cob, place 3 in/ })).toBeTruthy()
  })

  it('saves nothing when nothing changed', async () => {
    const { sheet, saved } = await open()
    fireEvent.click(sheet.getByTestId('team-done'))
    await waitFor(() => expect(screen.queryByTestId('team-sheet')).toBeNull())
    expect(saved()).toEqual([])
  })
})

describe('looking for somebody', () => {
  const names = () => screen.getAllByTestId('creature-tile').map((link) => link.getAttribute('aria-label')!.split(',')[0])

  it('shows only the team, in the chosen order, and says how many', async () => {
    const { asked } = prepare('/collection')
    await click('roster-filter')
    await click('roster-team')
    await click('filter-sheet-done')
    await waitFor(() => expect(names()).toEqual(['Ash', 'Bay', 'Cob']))
    expect(screen.getByTestId('roster-count').textContent).toBe('3 of 5')
    expect(asked.at(-1)?.get('ids')).toBe('a,b,c')
    await click('roster-way')
    await waitFor(() => expect(names()).toEqual(['Cob', 'Bay', 'Ash']))
  })

  it('takes one filter away at its chip', async () => {
    const { asked } = prepare('/collection?role=Combat&search=ay')
    await click('chip-role')
    await waitFor(() => expect(asked.at(-1)?.has('role')).toBe(false))
    expect(asked.at(-1)?.get('search')).toBe('ay')
    await click('roster-search-clear')
    await waitFor(() => expect(asked.at(-1)?.has('search')).toBe(false))
  })

  it('helps when nobody answers', async () => {
    prepare('/collection?role=Tanker', undefined, { 'GET roster': () => ({ body: { creatures: [], total: 0, page: 1, pageCount: 1 } }) })
    expect((await screen.findByTestId('empty-state')).textContent).toContain('None of yours is Tanker yet')
  })

  it('shows everybody again with one press', async () => {
    prepare('/collection?team=1&role=Tanker')
    const empty = await screen.findByTestId('empty-state')
    expect(empty.textContent).toContain('Nobody is all of that at once')
    fireEvent.click(within(empty).getByTestId('roster-clear'))
    await waitFor(() => expect(screen.getAllByTestId('creature-tile')).toHaveLength(5))
  })
})
