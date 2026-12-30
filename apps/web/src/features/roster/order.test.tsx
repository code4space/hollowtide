import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { creature, mockApi, signedInHandlers } from '../../test/fixtures'
import { loadSettings, SETTINGS_KEY } from '../settings/settingsSlice'
import { renderApp } from '../../test/renderApp'

function open(path: string) {
  const asked: URLSearchParams[] = []
  mockApi({
    ...signedInHandlers,
    'GET roster': (_body, request) => {
      asked.push(new URL(request.url).searchParams)
      return { body: { creatures: [creature], total: 1, page: 1, pageCount: 1 } }
    },
  })
  const app = renderApp(path)
  const lastOrder = () => [asked.at(-1)?.get('sort'), asked.at(-1)?.get('way')]
  return { ...app, asked, lastOrder }
}
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
async function choose(sort: string) {
  await click('roster-sort')
  await click(`roster-sort-${sort}`)
}

beforeEach(() => localStorage.clear())

describe('the chosen order', () => {
  it('stays when the player opens a Familiar and comes back', async () => {
    const { lastOrder } = open('/collection')
    await choose('tier')
    await waitFor(() => expect(lastOrder()[0]).toBe('tier'))
    await click('creature-tile')
    await screen.findByTestId('screen-creature')
    await click('nav-back')
    await screen.findByTestId('screen-collection')
    expect((await screen.findByTestId('roster-sort')).getAttribute('aria-label')).toContain('Rarest')
    expect(lastOrder()[0]).toBe('tier')
  })

  it('is the same before a battle, by any link', async () => {
    const { router, lastOrder } = open('/collection')
    await choose('tier')
    await act(() => router.navigate('/'))
    await act(() => router.navigate('/prepare'))
    await screen.findByTestId('pick-tile')
    expect(lastOrder()[0]).toBe('tier')
  })

  it('is left alone by every filter, and leaves them alone', async () => {
    const { router, asked, lastOrder } = open('/collection')
    await choose('tier')
    await click('roster-filter')
    await click('roster-element-tide')
    await click('roster-role-Tanker')
    await click('filter-sheet-done')
    await waitFor(() => expect(asked.at(-1)?.get('role')).toBe('Tanker'))
    expect(lastOrder()).toEqual(['tier', 'down'])
    await click('roster-way')
    await waitFor(() => expect(lastOrder()).toEqual(['tier', 'up']))
    expect(asked.at(-1)?.get('element')).toBe('tide')
    await click('roster-reset')
    await waitFor(() => expect(asked.at(-1)?.has('role')).toBe(false))
    expect(lastOrder()).toEqual(['tier', 'up'])
    expect(router.state.location.search).toBe('')
  })

  it('is there again after a reload', async () => {
    open('/collection')
    await choose('level')
    await click('roster-way')
    expect(loadSettings()).toMatchObject({ rosterSort: 'level', rosterWay: 'up' })
  })

  it('follows another tab instead of writing over it', async () => {
    const { lastOrder } = open('/collection')
    await screen.findByTestId('creature-tile')
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...loadSettings(), rosterSort: 'power' }))
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SETTINGS_KEY })))
    await waitFor(() => expect(lastOrder()[0]).toBe('power'))
  })

  it('forgives what it cannot read', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ rosterSort: 'loudest', rosterWay: 7 }))
    expect(loadSettings()).toMatchObject({ rosterSort: 'newest', rosterWay: 'down' })
  })
})

describe('an order in a shared link', () => {
  it('counts for this visit and is not remembered', async () => {
    const { router, lastOrder } = open('/collection?sort=name&way=up')
    await screen.findByTestId('creature-tile')
    expect(lastOrder()).toEqual(['name', 'up'])
    expect(loadSettings().rosterSort).toBe('newest')
    await act(() => router.navigate('/prepare'))
    await screen.findByTestId('pick-tile')
    expect(lastOrder()).toEqual(['newest', 'down'])
  })

  it('gives way once the player chooses', async () => {
    const { router, lastOrder } = open('/collection?sort=name&way=up&element=tide')
    await choose('tier')
    await waitFor(() => expect(lastOrder()).toEqual(['tier', 'down']))
    expect(router.state.location.search).toBe('?element=tide')
  })
})
