import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query'
import type { AuthResponse } from '@hollowtide/contracts'
import { signedIn, signedOut, unreachable } from './session'

export const CSRF_HEADER = { 'X-Requested-With': 'game' }

interface SessionRoot {
  session: { accessToken: string | null }
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${window.location.origin}/api`,
  credentials: 'same-origin',
  timeout: 30_000,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as SessionRoot).session.accessToken
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

type BaseApi = Parameters<typeof rawBaseQuery>[1]

export interface RefreshOutcome {
  player?: AuthResponse['player']
}

let pendingRefresh: Promise<RefreshOutcome> | null = null

async function requestRefresh(api: BaseApi): Promise<RefreshOutcome> {
  const result = await rawBaseQuery({ url: 'auth/refresh', method: 'POST', headers: CSRF_HEADER }, api, {})
  if (result.data) {
    const auth = result.data as AuthResponse
    api.dispatch(signedIn(auth.accessToken))
    return { player: auth.player }
  }
  const status = result.error?.status
  api.dispatch(status === 401 || status === 403 ? signedOut() : unreachable())
  return {}
}

// single flight, shared with boot
export function refreshSession(api: BaseApi): Promise<RefreshOutcome> {
  pendingRefresh ??= requestRefresh(api).finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh
}

export const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const tokenOf = () => (api.getState() as SessionRoot).session.accessToken
  const url = typeof args === 'string' ? args : args.url
  const sentToken = tokenOf()
  const result = await rawBaseQuery(args, api, extra)
  if (result.error?.status !== 401 || url.startsWith('auth/')) return result

  // another request may have refreshed already
  if (tokenOf() === sentToken) await refreshSession(api)
  return tokenOf() && tokenOf() !== sentToken ? rawBaseQuery(args, api, extra) : result
}
