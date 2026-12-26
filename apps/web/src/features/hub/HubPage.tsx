import type { CSSProperties } from 'react'
import type { Feature } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetAdventureQuery, useGetDeepQuery, useGetFriendsQuery, useGetGuideQuery, useGetLobbyQuery, useGetPlayerQuery, useGetTowerQuery } from '../../api/endpoints'
import { useAppSelector } from '../../app/store'
import { Screen } from '../../ui/Screen'
import { ErrorState, QueryState, Skeleton } from '../../ui/states'
import { isRunning } from '../duel/duelSlice'
import { pickCall } from './call'
import { Home } from './Home'
import { frame } from './scene/camera'
import { useViewport } from './viewport'

const FRESH = { refetchOnMountOrArgChange: true }

// What is locked is not asked for
function useNews(open: readonly Feature[]) {
  const closed = (feature: Feature) => ({ ...FRESH, skip: !open.includes(feature) })
  const tower = useGetTowerQuery(undefined, closed('tower')).data
  const adventure = useGetAdventureQuery(undefined, closed('adventure')).data
  const deep = useGetDeepQuery(undefined, closed('deep')).data
  const duels = { skip: !open.includes('duels') }
  const callers = (useGetLobbyQuery(undefined, duels).data?.calls.length ?? 0) + (useGetFriendsQuery(undefined, duels).data?.received.length ?? 0)
  return { run: tower?.run, adventure, callers, deep }
}

export default function HubPage() {
  const player = useGetPlayerQuery()
  const active = useGetActiveBattleQuery(undefined, FRESH)
  const journey = player.data?.journey
  const { run, adventure, callers, deep } = useNews(journey?.open ?? [])
  const guide = useGetGuideQuery(undefined, { ...FRESH, skip: !journey?.step })
  const duel = useAppSelector((state) => state.duel.view)
  const { width, height } = useViewport()
  // Frames and scene share one size of pixel
  const pixel = Math.max(2, frame(width, height, 0).scale)

  return (
    <div className="home-pixel" style={{ '--u': `${pixel}px` } as CSSProperties}>
      <Screen title="Harbour" hideTitle back={null} scene={null} testId="screen-hub">
        <h2 className="sr-only">The harbour</h2>
        {active.isError && <ErrorState error={active.error} onRetry={active.refetch} />}
        <QueryState query={player} skeleton={<Skeleton height={160} count={2} />}>
          {(data) => (
            <Home
              player={data}
              callers={callers}
              deep={deep}
              locks={guide.data?.locks}
              call={pickCall({
                player: data, battle: active.data?.battle, run, duel: isRunning(duel) ? duel : null, adventure, deep,
              })}
            />
          )}
        </QueryState>
      </Screen>
    </div>
  )
}
