import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CreatureView } from '@hollowtide/contracts'
import { creature, mockApi, player, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'
import { sidesOf } from './sides'

const other: CreatureView = { ...creature, id: 'c2', power: 300, stats: { hp: 160, atk: 80, def: 40, spd: 75 }, species: { ...creature.species, id: 9, name: 'Otherkin' } }

function open(path: string, more: Parameters<typeof mockApi>[0] = {}) {
  const me = { ...player, loadout: ['c1', 'c2'] }
  mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: me } }),
    'GET player': () => ({ body: me }),
    'GET roster/c2': () => ({ body: other }),
    'GET roster': () => ({ body: { creatures: [creature, other], total: 2, page: 1, pageCount: 1 } }),
    ...more,
  })
  renderApp(path)
}
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))

describe('sides of a comparison', () => {
  it('knows who leads and by how much', () => {
    expect(sidesOf([creature, other], 'hp').map(({ value, best, lead }) => [value, best, lead])).toEqual([[120, false, 0], [160, true, 40]])
    expect(sidesOf([creature, other], 'atk').some(({ best }) => best)).toBe(false)
  })
})

describe('comparing', () => {
  it('puts two from the shelves side by side and then lets go', async () => {
    open('/collection')
    await click('roster-compare')
    const tiles = await screen.findAllByTestId('compare-tile')
    fireEvent.click(tiles[0]!)
    fireEvent.click(tiles[1]!)
    const sheet = within(await screen.findByTestId('compare-sheet'))
    expect(await sheet.findByRole('heading', { name: 'Testkin' })).toBeTruthy()
    expect(sheet.getByRole('heading', { name: 'Otherkin' })).toBeTruthy()
    expect(sheet.getByText('+40')).toBeTruthy()
    expect(sheet.getAllByText('Nova')).toHaveLength(2)
    fireEvent.click(sheet.getByTestId('modal-close'))
    await waitFor(() => expect(screen.getAllByTestId('creature-tile')).toHaveLength(2))
  })

  it('says when somebody could not be fetched, and tries again', async () => {
    let works = false
    open('/collection', { 'GET roster/c2': () => (works ? { body: other } : { status: 500, body: { error: { code: 'internal', message: 'The roost did not answer' } } }) })
    await click('roster-compare')
    for (const tile of await screen.findAllByTestId('compare-tile')) fireEvent.click(tile)
    const sheet = within(await screen.findByTestId('compare-sheet'))
    expect(await sheet.findByText('The roost did not answer')).toBeTruthy()
    works = true
    fireEvent.click(sheet.getByTestId('retry'))
    expect(await sheet.findByRole('heading', { name: 'Otherkin' })).toBeTruthy()
  })

  it('starts from a creature with the team at hand', async () => {
    open('/collection/c1?page=nature')
    await click('compare-kin')
    const [first] = await screen.findAllByTestId('finder-row')
    expect(first!.textContent).toContain('Otherkin')
    expect(first!.textContent).toContain('Place 2 in your team')
    fireEvent.click(first!)
    expect(await screen.findByTestId('compare-c2')).toBeTruthy()
  })
})
