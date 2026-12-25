import { useEffect, type CSSProperties } from 'react'
import { useGetLobbyQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { Screen } from '../../ui/Screen'
import { QueryState } from '../../ui/states'
import { Backdrop } from '../../stage/Backdrop'
import { useStage } from '../../stage/useStage'
import { Lobby } from './Lobby'
import { overlayOf } from './scene/places'
import { Ring } from './scene/Ring'
import './ring.css'

const EVENING = ['#33296b', '#d57584', '#241a3c'] as const

const LampsOut = () => (
  <>
    <p className="rival-sign" role="status" data-testid="skeleton"><span className="sign-main">Lighting the lamps...</span></p>
    <div className="quay" />
  </>
)

export default function DuelPage() {
  const query = useGetLobbyQuery(undefined, { refetchOnMountOrArgChange: true })
  const { canvas, play, view } = useStage(Ring.open)
  // Duel music ready on arrival
  useEffect(() => audio.prepare('rival'), [])
  return (
    <Screen title="Duels" testId="screen-duel" scene={null}>
      <div className="ring-ground" data-tall={view.tall} style={overlayOf(view) as CSSProperties}>
        <div className="ring-view"><Backdrop canvas={canvas} view={view} ready={play !== null} colors={EVENING} /></div>
        <QueryState query={query} skeleton={<LampsOut />}>
          {(lobby) => <Lobby lobby={lobby} heardAt={query.fulfilledTimeStamp ?? 0} onStale={query.refetch} ring={play} tall={view.tall} />}
        </QueryState>
      </div>
    </Screen>
  )
}
