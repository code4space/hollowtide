import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { creature, guideFor, learner, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

const open = (patch: Partial<typeof player> = {}) => {
  const body = { ...player, ...patch }
  mockApi({ ...signedInHandlers, 'POST auth/refresh': () => ({ body: { accessToken: 't', player: body } }), 'GET player': () => ({ body }) })
  return renderApp('/')
}

describe('the home', () => {
  beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null))

  it('hangs eight places on the quay board, in three groups', async () => {
    open()
    const board = await screen.findByRole('navigation', { name: 'Places' })
    expect(within(board).getAllByRole('link')).toHaveLength(8)
    expect(within(board).getAllByRole('list').map((list) => list.getAttribute('aria-label'))).toEqual(['Go out', 'Crew', 'You'])
  })

  it('opens a porthole once its news has been told, and shines where something waits', async () => {
    localStorage.setItem('hollowtide.guide.p1', JSON.stringify({ seen: ['cove', 'harbour', 'adventure'], visited: ['cove', 'harbour', 'adventure'], hints: [], offered: [], told: null, folded: false, goodbye: false }))
    const someone = learner(['cove', 'harbour', 'adventure', 'encounter'])
    mockApi({ ...signedInHandlers, 'POST auth/refresh': () => ({ body: { accessToken: 't', player: someone } }), 'GET player': () => ({ body: someone }), 'GET guide': () => ({ body: guideFor(someone) }) })
    renderApp('/')
    const port = (id: string) => screen.getByTestId(id).querySelector<HTMLElement>('.porthole')!
    await screen.findByTestId('hub-encounter')
    expect(port('hub-tower').dataset.lid).toBe('shut')
    expect(port('hub-encounter').dataset.lid).toBe('shut')
    fireEvent.click(await screen.findByTestId('news-later'))
    await waitFor(() => expect(port('hub-encounter').dataset.lid).toBe('opens'))
    expect(port('hub-encounter').querySelector('.porthole-beacon')).toBeTruthy()
    expect(port('hub-tower').querySelector('.porthole-beacon')).toBeNull()
    localStorage.clear()
  })

  it('counts wins and losses properly', async () => {
    open({ record: { wins: 1, losses: 2 } })
    expect(await screen.findByText('1 win, 2 losses')).toBeTruthy()
  })

  it('keeps charms in the pouch until asked, Escape closes it', async () => {
    open()
    const pouch = await screen.findByRole('button', { name: /charms in your pouch/ })
    expect(screen.getByTestId('balance-reed').closest('[hidden]')).toBeTruthy()
    fireEvent.click(pouch)
    expect(screen.getByTestId('balance-reed').closest('[hidden]')).toBeNull()
    fireEvent.keyDown(pouch, { key: 'Escape' })
    expect(pouch.getAttribute('aria-expanded')).toBe('false')
  })

  it('lets you pet and visit each driftkin', async () => {
    open()
    const kin = await screen.findByRole('button', { name: `Pet ${creature.species.name}` })
    fireEvent.click(kin)
    expect(screen.getByRole('link', { name: 'Visit' }).getAttribute('href')).toBe(`/collection/${creature.id}`)
  })

  it('has one element for each test id, though the call and the board lead to one place', async () => {
    open()
    await screen.findByTestId('hub-adventure')
    await waitFor(() => expect(screen.getAllByTestId(/^hub-/).map((element) => element.dataset.testid)).toHaveLength(new Set(screen.getAllByTestId(/^hub-/).map((element) => element.dataset.testid)).size))
  })
})
