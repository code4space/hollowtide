import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { CreatureView, Role } from '@hollowtide/contracts'
import { creature, mockApi, player, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'

const kin = (id: string, name: string, role: Role, power: number, number: number): CreatureView => ({
  ...creature, id, power, species: { ...creature.species, id: number, name, role, weakTo: [] },
})
const crowd = [kin('a', 'Ash', 'Combat', 500, 1), kin('b', 'Bay', 'Combat', 400, 2), kin('c', 'Cob', 'Support', 300, 3), kin('d', 'Dell', 'Tanker', 450, 4), kin('b2', 'Bay', 'Combat', 420, 2)]
const fullCrew = (ids: string[]) => new Set(crowd.filter(({ id }) => ids.includes(id)).map(({ species }) => species.role)).size === 3

function prepare(path = '/prepare', loadout = ['a', 'b', 'c'], more: Parameters<typeof mockApi>[0] = {}) {
  const me = { ...player, loadout, creatureCount: crowd.length }
  const asked: URLSearchParams[] = []
  const calls = mockApi({
    ...signedInHandlers,
    ...Object.fromEntries(crowd.map((one) => [`GET roster/${one.id}`, () => ({ body: one })])),
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: me } }),
    'GET player': () => ({ body: me }),
    'PUT player/loadout': () => ({ body: me }),
    'GET roster': (_body, request) => {
      const params = new URL(request.url).searchParams
      asked.push(params)
      const [role, ids] = [params.get('role'), params.get('ids')?.split(',')]
      const creatures = crowd.filter(({ id, species }) => (!role || species.role === role) && (!ids || ids.includes(id))).sort((x, y) => (params.get('way') === 'up' ? x.power - y.power : y.power - x.power))
      return { body: { creatures, total: creatures.length, page: 1, pageCount: 1 } }
    },
    'GET roster/team': (_body, request) => {
      const ids = new URL(request.url).searchParams.get('ids')!.split(',')
      return { body: { bonuses: fullCrew(ids) ? ['Full Crew: all stats +8%'] : [], bonds: [], gap: null } }
    },
    ...more,
  })
  renderApp(path)
  return { calls, asked }
}
const tile = async (name: RegExp) => screen.findByRole('button', { name })
const pick = async (name: RegExp) => fireEvent.click(await tile(name))
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
const preview = () => screen.getByTestId('team-preview').textContent
const placed = () => screen.getAllByTestId('tile-place').map((sign) => [sign.textContent, sign.closest('button, a')?.getAttribute('aria-label')?.split(',')[0]])

beforeEach(() => localStorage.clear())

describe('choosing a team', () => {
  it('shows the place of every member on its tile, in words too', async () => {
    prepare()
    await tile(/^Ash, place 1 in your team/)
    expect(placed().sort()).toEqual([['1', 'Ash'], ['2', 'Bay'], ['3', 'Cob']])
  })

  it('warns when nobody stands in front, and finds somebody who does', async () => {
    const { asked } = prepare()
    expect(await screen.findByText(/No Tanker/)).toBeTruthy()
    await click('seek-Tanker')
    await waitFor(() => expect(asked.at(-1)?.get('role')).toBe('Tanker'))
  })

  it('tells what a pick would change before it is made', async () => {
    prepare()
    await screen.findByText(/No Tanker/)
    fireEvent.pointerEnter(await tile(/^Dell/), { pointerType: 'mouse' })
    await waitFor(() => expect(preview()).toContain('Gains Full Crew'))
    expect(preview()).toContain('Dell for Bay')
    expect(preview()).toContain('+50 power')
    fireEvent.pointerLeave(await tile(/^Dell/), { pointerType: 'mouse' })
    await waitFor(() => expect(preview()).toContain('No Tanker'))
  })

  it('asks who makes room in a full team, swaps, and takes it back', async () => {
    prepare()
    await screen.findByText(/No Tanker/)
    await pick(/^Dell/)
    expect(await screen.findByText('Who makes room for Dell?')).toBeTruthy()
    await waitFor(() => expect(preview()).toContain('Dell for Bay'))
    await click('berth-1')
    await waitFor(() => expect(placed().sort()).toEqual([['1', 'Ash'], ['2', 'Dell'], ['3', 'Cob']]))
    await click('team-undo')
    await waitFor(() => expect(placed().sort()).toEqual([['1', 'Ash'], ['2', 'Bay'], ['3', 'Cob']]))
    expect(screen.getByTestId('team-undo').hasAttribute('disabled')).toBe(true)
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
    expect((await screen.findByTestId('team-note')).textContent).toContain('Full Crew')
    expect(placed().map(([, name]) => name).sort()).toEqual(['Ash', 'Cob', 'Dell'])
    await click('team-undo')
    await waitFor(() => expect(placed().map(([, name]) => name).sort()).toEqual(['Ash', 'Bay', 'Cob']))
  })

  it('never lets a late suggestion undo what the player did meanwhile', async () => {
    prepare('/collection')
    await click('change-team')
    await screen.findByTestId('suggest-team')
    fireEvent.click(screen.getByTestId('suggest-team'))
    fireEvent.click(screen.getByTestId('cancel-team'))
    await act(() => new Promise((pass) => { setTimeout(pass, 300) }))
    expect(placed().map(([, name]) => name).sort()).toEqual(['Ash', 'Bay', 'Cob'])
  })

  it('works with keys alone: place, newcomer, and back', async () => {
    prepare()
    await tile(/^Ash, place 1 in/)
    await act(async () => { fireEvent.keyDown(document.body, { key: '2' }) })
    expect(await screen.findByText('Who takes the place of Bay?')).toBeTruthy()
    expect(document.activeElement?.getAttribute('data-testid')).toBe('pick-tile')
    await pick(/^Dell/)
    await waitFor(() => expect(placed()).toContainEqual(['2', 'Dell']))
    await act(async () => { fireEvent.keyDown(document.body, { key: 'u' }) })
    await waitFor(() => expect(placed()).toContainEqual(['2', 'Bay']))
  })
})

describe('changing the team in the collection', () => {
  it('uses the same places, and saves only when asked', async () => {
    const { calls } = prepare('/collection')
    await click('change-team')
    await pick(/^Dell/)
    await click('dock-place-0')
    await waitFor(() => expect(placed()).toContainEqual(['1', 'Dell']))
    expect(calls.some(({ key }) => key === 'PUT player/loadout')).toBe(false)
    await click('save-team')
    await waitFor(() => expect(calls.find(({ key }) => key === 'PUT player/loadout')?.body).toEqual({ creatureIds: ['d', 'b', 'c'] }))
  })
})

describe('looking for somebody', () => {
  it('shows only the team, in the chosen order, and says how many', async () => {
    const { asked } = prepare('/collection')
    await click('roster-filter')
    await click('roster-team')
    await click('filter-sheet-done')
    await waitFor(() => expect(screen.getAllByTestId('creature-tile')).toHaveLength(3))
    expect(screen.getAllByTestId('creature-tile').map((link) => link.getAttribute('aria-label')!.split(',')[0])).toEqual(['Ash', 'Bay', 'Cob'])
    expect(screen.getByTestId('roster-count').textContent).toBe('3 of 5')
    expect(asked.at(-1)?.get('ids')).toBe('a,b,c')
    await click('roster-way')
    await waitFor(() => expect(screen.getAllByTestId('creature-tile').map((link) => link.getAttribute('aria-label')!.split(',')[0])).toEqual(['Cob', 'Bay', 'Ash']))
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
    prepare('/collection?team=1&role=Tanker')
    const empty = await screen.findByTestId('empty-state')
    expect(empty.textContent).toContain('None of yours is Tanker yet')
    fireEvent.click(within(empty).getByTestId('roster-clear'))
    await waitFor(() => expect(screen.getAllByTestId('creature-tile')).toHaveLength(5))
  })
})
