import { Link } from 'react-router-dom'
import { EmptyState, ErrorAlert, ErrorState, Skeleton } from '../../ui/states'
import { DrillLayer } from '../practice/drill/DrillLayer'
import { DrillStrip } from '../practice/drill/DrillStrip'
import { useDrill } from '../practice/drill/useDrill'
import { LessonResult } from '../practice/end/LessonResult'
import { Arena } from './Arena'
import { ResultView } from './result/ResultView'
import { useBattle } from './useBattle'
import { useBattleMusic } from './useBattleMusic'

export default function BattlePage() {
  const { shown, final, frame, sheets, playing, log, busy, notice, error, active, loading, act, lead, forfeit, skipAhead } = useBattle()
  const lesson = useDrill({ battle: final, busy, act })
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

  // The last word comes before the result
  if (!playing && final.winner !== null && !lesson.speech) return final.lesson ? <LessonResult battle={final} /> : <ResultView battle={final} />

  return (
    <>
      <Arena
        battle={shown}
        frame={frame}
        sheets={sheets}
        log={log}
        busy={busy}
        playing={playing}
        waiting={lesson.speech ? '' : undefined}
        lead={lesson.drill && { gate: lesson.gate, speaks: lesson.speech !== null, strip: <DrillStrip lesson={lesson} /> }}
        act={lesson.act}
        sendLead={lead}
        forfeit={forfeit}
        skipAhead={skipAhead}
        status={
          <>
            {notice && <p className="alert" role="status">{notice}</p>}
            <ErrorAlert error={error} />
          </>
        }
      />
      <DrillLayer lesson={lesson} />
    </>
  )
}
