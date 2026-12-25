import type { AlmanacView } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { Spread } from '../book/Book'
import { ChapterList } from './ChapterList'
import { Milestones } from './Milestones'
import { TrailMap } from './TrailMap'
import './contents.css'

export function ContentsSpread({ view }: { view: AlmanacView }) {
  const { data: player } = api.endpoints.getPlayer.useQueryState()
  const { befriended, met, total, milestones, entries } = view
  return (
    <Spread
      left={(
        <>
          <header className="contents-title">
            <p className="type-label">{player ? `Kept by ${player.username}` : 'Kept by a drifter'}</p>
            <h2>The Driftkin Almanac</h2>
            <p className="contents-count" data-testid="almanac-count">
              <strong>{befriended}</strong> of {total} befriended, <strong>{met}</strong> met
            </p>
          </header>
          <TrailMap befriended={befriended} total={total} milestones={milestones} />
          <Milestones befriended={befriended} milestones={milestones} />
        </>
      )}
      right={<ChapterList entries={entries} />}
    />
  )
}
