import { Link } from 'react-router-dom'
import { EmptyState, ErrorAlert, ErrorState, Skeleton } from '../../ui/states'
import { CoachLayer } from '../practice/coach/CoachLayer'
import { LessonResult } from '../practice/end/LessonResult'
import { Arena } from './Arena'
import { ResultView } from './result/ResultView'
import { useBattle } from './useBattle'
import { useBattleMusic } from './useBattleMusic'

export default function BattlePage() {
  const { shown, final, frame, sheets, playing, log, busy, notice, error, active, loading, act, forfeit, skipAhead } = useBattle()
  useBattleMusic(shown, frame)

  if (!shown || !final) {
    return (
      <div className="screen">
        <main className="screen-body">
          {loading ? (
            <Skeleton height={200} count={2} />
          ) : active.isError ? (
            <ErrorState error={active.error} onRetry={active.refetch} />
          ) : (
            <EmptyState title="No active battle">
              {notice && <p role="status">{notice}</p>}
              <Link className="btn btn-orange" to="/">Back to the harbour</Link>
            </EmptyState>
          )}
        </main>
      </div>
    )
  }

  if (!playing && final.winner !== null) return final.lesson ? <LessonResult battle={final} /> : <ResultView battle={final} />

  return (
    <>
      <Arena
        battle={shown}
        frame={frame}
        sheets={sheets}
        log={log}
        busy={busy}
        playing={playing}
        act={act}
        forfeit={forfeit}
        skipAhead={skipAhead}
        status={
          <>
            {notice && <p className="alert" role="status">{notice}</p>}
            <ErrorAlert error={error} />
          </>
        }
      />
      {final.lesson && <CoachLayer battle={final} busy={busy} />}
    </>
  )
}
