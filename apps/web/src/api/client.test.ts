import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createStore } from '../app/store'
import { mockApi, player } from '../test/fixtures'
import { api } from './endpoints'
import { signedIn } from './session'

const unauthorized = { status: 401, body: { error: { code: 'auth', message: 'expired' } } }

function setup(refresh: { status?: number; body?: unknown }) {
  const calls = mockApi({
    'GET player': (_body, request) =>
      request.headers.get('Authorization') === 'Bearer new' ? { body: player } : unauthorized,
    'GET gacha': (_body, request) =>
      request.headers.get('Authorization') === 'Bearer new' ? { body: {} } : unauthorized,
    'POST auth/refresh': () => refresh,
  })
  const store = createStore()
  store.dispatch(signedIn('old'))
  return { store, calls }
}

describe('api client', () => {
  it('refreshes once for parallel 401s and retries', async () => {
    const { store, calls } = setup({ body: { accessToken: 'new', player } })
    const [first, second] = await Promise.all([
      store.dispatch(api.endpoints.getPlayer.initiate()),
      store.dispatch(api.endpoints.getGacha.initiate()),
    ])
    expect(first.data).toEqual(player)
    expect(second.isSuccess).toBe(true)
    const refreshes = calls.filter((call) => call.key === 'POST auth/refresh')
    expect(refreshes).toHaveLength(1)
    expect(refreshes[0]!.headers.get('X-Requested-With')).toBe('game')
    expect(JSON.stringify({ ...localStorage })).not.toContain('new')
  })

  it('signs out when the refresh is rejected', async () => {
    const { store } = setup(unauthorized)
    await store.dispatch(api.endpoints.getPlayer.initiate())
    await waitFor(() => expect(store.getState().session.status).toBe('signedOut'))
  })

  it('reports unreachable when the refresh fails on the server', async () => {
    const { store } = setup({ status: 503 })
    await store.dispatch(api.endpoints.getPlayer.initiate())
    expect(store.getState().session.status).toBe('unreachable')
  })
})
