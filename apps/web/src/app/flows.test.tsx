import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { creature, makeBattle, mockApi, player, signedInHandlers, species } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

const gacha = {
  encounter: {
    id: 'e1', species, failedThrows: 0,
    chances: { reed: 40, shell: 60, pearl: 80, moon: 100 },
  },
  balances: player.balances,
  pity: { drawsSinceRare: 3, guaranteedAt: 20, rareTier: 6 },
}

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
    fireEvent.change(screen.getByTestId('auth-password'), { target: { value: 'secret123' } })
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

  it('reveals a caught creature after the throw', async () => {
    const calls = mockApi({
      ...signedInHandlers,
      'GET gacha': () => ({ body: gacha }),
      'POST gacha/throw': () => ({
        body: { caught: true, chance: 40, creature, duplicate: { starGained: false, shards: 7 }, state: { ...gacha, encounter: null } },
      }),
    })
    renderApp('/encounter')

    const charm = await screen.findByTestId('throw-reed')
    expect(charm.textContent).toContain('40%')
    fireEvent.click(charm)
    const result = await screen.findByTestId('throw-result', undefined, { timeout: 4000 })
    expect(result.textContent).toContain('You caught Testkin')
    expect(screen.getByTestId('duplicate-result').textContent).toContain('7 shards')
    expect(calls.find((call) => call.key === 'POST gacha/throw')?.body).toEqual({ encounterId: 'e1', charm: 'reed' })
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
