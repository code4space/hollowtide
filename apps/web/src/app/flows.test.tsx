import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { markSeen } from '../features/gacha/show/memory'
import { creature, makeBattle, mockApi, player, signedInHandlers, species } from '../test/fixtures'
import { baited, makeAnswer, makeDuplicate, makeGlade, makeGuest } from '../test/guests'
import { renderApp } from '../test/renderApp'

describe('app flows', () => {
  it('sends anonymous visitors to login and shows field errors', async () => {
    const calls = mockApi({
      'POST auth/refresh': () => ({ status: 401 }),
      'POST auth/register': () => ({
        status: 400,
        body: { error: { code: 'invalid', message: 'Invalid', fields: { username: 'Already taken' } } },
      }),
    })
    renderApp('/collection')

    fireEvent.click(await screen.findByTestId('auth-tab-register'))
    fireEvent.change(screen.getByTestId('auth-username'), { target: { value: 'marlow' } })
    for (const id of ['auth-password', 'auth-again']) fireEvent.change(screen.getByTestId(id), { target: { value: 'secret123' } })
    fireEvent.submit(screen.getByTestId('auth-submit').closest('form')!)

    expect(await screen.findByText('Already taken')).toBeTruthy()
    expect(screen.getByTestId('auth-username').getAttribute('aria-invalid')).toBe('true')
    expect(calls.at(-1)?.headers.get('X-Requested-With')).toBe('game')
  })

  it('forces new players to pick a starter', async () => {
    mockApi({
      ...signedInHandlers,
      'POST auth/refresh': () => ({ body: { accessToken: 't', player: { ...player, needsStarter: true } } }),
      'GET starter': () => ({ body: { options: [species] } }),
    })
    const { router } = renderApp('/')
    expect(await screen.findByTestId('starter-card')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/starter')
  })

  it('shows the resume banner and team on the hub', async () => {
    mockApi({ ...signedInHandlers, 'GET battles/active': () => ({ body: { battle: makeBattle() } }) })
    renderApp('/')
    expect(await screen.findByTestId('resume-battle')).toBeTruthy()
    expect(await screen.findByText('Testkin')).toBeTruthy()
  })

  it('reveals a caught creature after the approach', async () => {
    const guest = makeGuest(4, { meeting: 'crew' })
    markSeen(guest)
    const calls = mockApi({
      ...signedInHandlers,
      'GET gacha': () => ({ body: makeGlade(guest) }),
      'POST gacha/approach': () => ({ body: makeGlade(baited(guest, 'shell')) }),
      'POST gacha/offer': () => ({ body: makeAnswer(true, makeGlade(null), { creature, duplicate: makeDuplicate({ shards: 7 }) }) }),
    })
    renderApp('/encounter')

    fireEvent.click(await screen.findByTestId('entrust'))
    const result = await screen.findByTestId('throw-result', undefined, { timeout: 8000 })
    expect(result.textContent).toContain('Testkin 4 is coming with you')
    expect(screen.getByTestId('duplicate-result').textContent).toContain('7 shards instead, and 10 dust')
    expect(calls.find((call) => call.key === 'POST gacha/offer')?.body).toEqual({ encounterId: 'guest-4', refusals: 0, touches: null })
  })

  it('requires confirmation before a High Stakes battle', async () => {
    const battle = makeBattle({ mode: 'highStakes' })
    const calls = mockApi({
      ...signedInHandlers,
      'GET roster': () => ({ body: { creatures: [creature], total: 1, page: 1, pageCount: 1 } }),
      'POST battles': () => ({ body: { battle, events: [] } }),
    })
    const { router } = renderApp('/prepare')

    fireEvent.click(await screen.findByTestId('mode-highStakes'))
    const start = screen.getByTestId('start-battle') as HTMLButtonElement
    expect(start.disabled).toBe(true)
    fireEvent.click(await screen.findByTestId('wager-c1'))
    fireEvent.click(start)
    const confirm = screen.getByTestId('wager-confirm') as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    fireEvent.click(screen.getByTestId('wager-accept'))
    fireEvent.click(confirm)

    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
    expect(calls.find((call) => call.key === 'POST battles')?.body).toEqual({
      mode: 'highStakes', creatureIds: ['c1'], wagerId: 'c1',
    })
  })

  it('offers retry when a query fails', async () => {
    let fail = true
    mockApi({
      ...signedInHandlers,
      'GET roster': () =>
        fail ? { status: 500 } : { body: { creatures: [], total: 0, page: 1, pageCount: 0 } },
    })
    renderApp('/collection')
    await screen.findByTestId('error-state')
    fail = false
    fireEvent.click(screen.getByTestId('retry'))
    expect(await screen.findByTestId('empty-state')).toBeTruthy()
  })
})
