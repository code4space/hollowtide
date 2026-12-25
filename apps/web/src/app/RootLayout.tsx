import { Suspense, useCallback, useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { api, useGetPlayerQuery, useRestoreSessionMutation } from '../api/endpoints'
import { checking } from '../api/session'
import { LiveLink } from '../features/duel/LiveLink'
import { Steering } from '../input/Steering'
import { preloadArt } from '../ui/preloadArt'
import { ErrorState } from '../ui/states'
import { Toasts } from '../ui/Toasts'
import { Adrift } from './Adrift'
import { Loading } from './Loading'
import { useAppDispatch, useAppSelector } from './store'

function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Outlet />
    </Suspense>
  )
}

function StarterGate() {
  const player = useGetPlayerQuery()
  const { pathname } = useLocation()

  if (!player.data) {
    if (!player.isError) return <Loading />
    return (
      <Adrift>
        <ErrorState error={player.error} onRetry={player.refetch} />
      </Adrift>
    )
  }
  if (player.data.needsStarter && pathname !== '/starter' && pathname !== '/cove' && pathname !== '/settings') {
    return <Navigate to="/starter" replace />
  }
  return (
    <>
      <Page />
      {!player.data.needsStarter && <LiveLink />}
    </>
  )
}

function Gate() {
  const status = useAppSelector((state) => state.session.status)
  const dispatch = useAppDispatch()
  const [restore] = useRestoreSessionMutation()
  const { pathname } = useLocation()

  const boot = useCallback(async () => {
    const player = (await restore()).data
    if (player) void dispatch(api.util.upsertQueryData('getPlayer', undefined, player))
  }, [restore, dispatch])

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => {
    if (status === 'signedOut') dispatch(api.util.resetApiState())
  }, [status, dispatch])

  if (status === 'checking') return <Loading />
  if (status === 'unreachable') {
    return (
      <Adrift>
        <ErrorState
          error={{ status: 'FETCH_ERROR' }}
          onRetry={() => {
            dispatch(checking())
            void boot()
          }}
        />
      </Adrift>
    )
  }
  if (status === 'signedOut') return pathname === '/login' ? <Page /> : <Navigate to="/login" replace />
  if (pathname === '/login') return <Navigate to="/" replace />
  return <StarterGate />
}

export function RootLayout() {
  useEffect(preloadArt, [])
  return (
    <>
      <Gate />
      <Toasts />
      <Steering />
    </>
  )
}
