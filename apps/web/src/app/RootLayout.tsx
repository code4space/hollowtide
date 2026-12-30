import { lazy, Suspense, useCallback, useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { api, useGetPlayerQuery, useRestoreSessionMutation } from '../api/endpoints'
import { checking } from '../api/session'
import { useCalls } from '../audio/useVoices'
import { LiveLink } from '../features/duel/LiveLink'
import { Doorway } from '../features/guide/Doorway'
import { GuideLayer } from '../features/guide/GuideLayer'
import { Steering } from '../input/Steering'
import { preloadArt } from '../ui/preloadArt'
import { ErrorState } from '../ui/states'
import { Toasts } from '../ui/Toasts'
import { Adrift } from './Adrift'
import { Loading } from './Loading'
import { Swell } from './Swell'
import { useAppDispatch, useAppSelector } from './store'

const KeepCodes = lazy(() => import('../features/auth/KeepCodes'))

function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Outlet />
    </Suspense>
  )
}

function PlayerGate() {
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
  const { needsStarter, journey } = player.data
  // The guide has its own way to a first partner
  if (needsStarter && !journey.step && pathname !== '/starter' && pathname !== '/settings') {
    return <Navigate to="/starter" replace />
  }
  return (
    <>
      <Doorway player={player.data}>
        <Page />
      </Doorway>
      <GuideLayer player={player.data} />
      <LiveLink duels={!needsStarter && journey.open.includes('duels')} />
    </>
  )
}

function Gate() {
  const { status, newCodes } = useAppSelector((state) => state.session)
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
  if (newCodes) return <Suspense fallback={<Loading />}><KeepCodes codes={newCodes} /></Suspense>
  if (pathname === '/login') return <Navigate to="/" replace />
  return <PlayerGate />
}

export function RootLayout() {
  useEffect(preloadArt, [])
  useCalls()
  return (
    <>
      <Gate />
      <Swell />
      <Toasts />
      <Steering />
    </>
  )
}
