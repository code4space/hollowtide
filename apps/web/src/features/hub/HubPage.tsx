import type { CSSProperties } from 'react'
import { useGetActiveBattleQuery, useGetAdventureQuery, useGetFriendsQuery, useGetLobbyQuery, useGetPlayerQuery, useGetTowerQuery } from '../../api/endpoints'
import { useAppSelector } from '../../app/store'
import { Screen } from '../../ui/Screen'
import { ErrorState, QueryState, Skeleton } from '../../ui/states'
import { isRunning } from '../duel/duelSlice'
import { pickCall } from './call'
import { Home } from './Home'
import { frame } from './scene/camera'
import { useViewport } from './viewport'

const FRESH = { refetchOnMountOrArgChange: true }

export default function HubPage() {
  const player = useGetPlayerQuery()
  const active = useGetActiveBattleQuery(undefined, FRESH)
  const tower = useGetTowerQuery(undefined, FRESH)
  const adventure = useGetAdventureQuery(undefined, FRESH)
  const duel = useAppSelector((state) => state.duel.view)
  const callers = (useGetLobbyQuery().data?.calls.length ?? 0) + (useGetFriendsQuery().data?.received.length ?? 0)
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
              call={pickCall({
                player: data, battle: active.data?.battle, run: tower.data?.run, duel: isRunning(duel) ? duel : null, adventure: adventure.data,
              })}
            />
          )}
        </QueryState>
      </Screen>
    </div>
  )
}
