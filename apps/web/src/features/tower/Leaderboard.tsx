import type { LeaderboardEntry } from '@hollowtide/contracts'
import { useGetLeaderboardQuery } from '../../api/endpoints'
import { iconOf, spireArt } from '../../lib/art'
import { Flag } from '../../ui/Flag'
import { Modal } from '../../ui/Modal'
import { QueryState, Skeleton } from '../../ui/states'
import { counted } from '../../lib/counted'

function Row({ entry, testId }: { entry: LeaderboardEntry; testId?: string }) {
  const { rank, username, title, flag, floor, rounds, sprite, you } = entry
  return (
    <li className="rank-row" data-you={you} data-testid={testId}>
      <span className="num rank"><span className="sr-only">Rank </span>{rank}</span>
      <img src={sprite ? iconOf(sprite) : spireArt('shade-0')} alt="" width={48} height={48} data-unmet={!sprite} />
      <span className="rank-name">
        <strong>{username}{you && ' (you)'} <Flag flag={flag} /></strong>
        {title && <span>{title}</span>}
      </span>
      <span className="rank-score">
        <span className="num">Floor {floor}</span>
        <span>{counted(rounds, 'round')}</span>
      </span>
    </li>
  )
}

export function Leaderboard({ onClose }: { onClose: () => void }) {
  const query = useGetLeaderboardQuery()
  return (
    <Modal title="Moth's wall of names" onClose={onClose} testId="leaderboard">
      <div className="ranks">
        <QueryState query={query} skeleton={<Skeleton height={48} count={4} />}>
          {({ entries, you }) => (
            <>
              {entries.length ? (
                <ol tabIndex={0} aria-label="Season ranking" data-own-arrows data-focus-first>
                  {entries.map((entry) => <Row key={entry.rank} entry={entry} />)}
                </ol>
              ) : (
                <p className="rank-free">
                  <img src={spireArt('moth')} alt="" />
                  <span>Nobody has cut a name this season. The first line is free, and Moth has a chisel ready.</span>
                </p>
              )}
              <div className="rank-own">
                {you ? <ol aria-label="Your place"><Row entry={{ ...you, you: true }} testId="own-rank" /></ol> : <p>Clear a floor this season to get your name on the wall.</p>}
              </div>
            </>
          )}
        </QueryState>
      </div>
    </Modal>
  )
}
