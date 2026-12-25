import { useState } from 'react'
import type { TowerView } from '@hollowtide/contracts'
import { useGetLeaderboardQuery } from '../../api/endpoints'
import { useShortcuts } from '../../input'
import { spireArt } from '../../lib/art'
import { Button } from '../../ui/Button'
import { TimeLeft } from '../journal/TimeLeft'
import { Leaderboard } from './Leaderboard'
import './wall.css'

const SHOWN = 8
const FREE = [1, 2, 3]

function Names() {
  const { data, isError } = useGetLeaderboardQuery()
  if (isError) return <p className="wall-note">The names are hard to read today.</p>
  if (!data) return <ol className="wall-names" aria-hidden>{FREE.map((rank) => <li key={rank}><span>{rank}</span></li>)}</ol>
  if (!data.entries.length) {
    return (
      <>
        <ol className="wall-names" aria-hidden>{FREE.map((rank) => <li key={rank}><span>{rank}</span></li>)}</ol>
        <p className="wall-note">Nobody has cut a name this season. The first line is free.</p>
      </>
    )
  }
  const shown = data.entries.slice(0, SHOWN)
  return (
    <ol className="wall-names" aria-label="Highest climbers">
      {shown.map(({ rank, username, floor, you }) => (
        <li key={rank} data-you={you}>
          <span>{rank}</span>
          <strong>{username}</strong>
          <span>{floor}</span>
        </li>
      ))}
      {data.you && !shown.some(({ you }) => you) && (
        <li data-you="true"><span>{data.you.rank}</span><strong>{data.you.username}</strong><span>{data.you.floor}</span></li>
      )}
    </ol>
  )
}

// Moth keeps the scores here
export function Wall({ tower, onSeasonEnd }: { tower: TowerView; onSeasonEnd: () => void }) {
  const [open, setOpen] = useState(false)
  useShortcuts({ l: { label: 'Read all the names', run: () => setOpen(true) } })
  return (
    <section className="wall" aria-label="This season">
      <img className="wall-moth" src={spireArt('moth')} alt="" />
      <h2>Names on the wall</h2>
      <div className="wall-marks">
        <p>Best floor <span className="num" data-testid="best">{tower.best}</span></p>
        <p>This season <span className="num" data-testid="season-best">{tower.seasonBest}</span></p>
      </div>
      <Names />
      <div className="wall-foot">
        <TimeLeft label="Season ends in" endsAt={tower.season.endsAt} onEnd={onSeasonEnd} />
        <Button hint="l" onClick={() => setOpen(true)} data-testid="open-leaderboard">Leaderboard</Button>
      </div>
      {open && <Leaderboard onClose={() => setOpen(false)} />}
    </section>
  )
}
