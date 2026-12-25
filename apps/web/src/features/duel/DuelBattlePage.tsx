import { Link } from 'react-router-dom'
import { EmptyState, ErrorAlert, ErrorState, Skeleton } from '../../ui/states'
import { Arena } from '../battle/Arena'
import { playerActor } from '../battle/commands'
import { ResultView } from '../battle/result/ResultView'
import { useBattleMusic } from '../battle/useBattleMusic'
import { DuelStrip } from './DuelStrip'
import { DuelVerdict } from './DuelVerdict'
import { useDuel } from './useDuel'
import './duel.css'

export default function DuelBattlePage() {
  const { view, heardAt, missed, line, current, shown, final, frame, sheets, playing, log, busy, error, act, forfeit, skipAhead } = useDuel()
  useBattleMusic(view?.result?.ending === 'void' ? null : shown)

  if (!view || !shown || !final) {
    return (
      <div className="screen">
        <main className="screen-body">
          {current.isFetching || view ? (
            <Skeleton height={200} count={2} />
          ) : current.isError ? (
            <ErrorState error={current.error} onRetry={current.refetch} />
          ) : (
            <EmptyState title="No duel is running">
              <Link className="btn btn-orange" to="/duel">Find a rival</Link>
              <Link to="/">Home</Link>
            </EmptyState>
          )}
        </main>
      </div>
    )
  }

  if (!playing && view.result) return <ResultView battle={view.battle}><DuelVerdict duel={view} /></ResultView>

  const rival = view.opponent.username
  const yourTurn = playerActor(view.battle) !== null
  return (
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
      roundLimit={view.roundLimit}
      waiting={playing || yourTurn ? undefined : `${rival} is choosing...`}
      versus={<DuelStrip duel={view} heardAt={heardAt} yourTurn={yourTurn} />}
      status={
        <>
          {line !== 'open' && <p className="alert" role="status" data-testid="duel-offline">Connection lost. Trying to return to the duel...</p>}
          {view.missesLeft < 3 && (
            <p className="alert" role="status" data-testid="missed-turn">
              Your time ran out, so your driftkin defended. {view.missesLeft === 1 ? 'Once more and you lose.' : `${view.missesLeft} more in a row and you lose.`}
            </p>
          )}
          {missed === 1 && !playing && <p role="status" data-testid="rival-missed">{rival} ran out of time and defended.</p>}
          <ErrorAlert error={error} />
        </>
      }
    />
  )
}
