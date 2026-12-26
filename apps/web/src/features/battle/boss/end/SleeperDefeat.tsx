import { Link } from 'react-router-dom'
import type { BattleView, DeepRewards } from '@hollowtide/contracts'
import { Learned } from './Learned'
import { levelsBelow } from './levels'
import './end.css'

const TooSmall = ({ by }: { by: number }) => (
  <p className="deep-levels" data-testid="deep-levels">
    <strong>Your team stood {by} levels below it, and that weighs more than any plan.</strong> <Link to="/adventure">Fights on the islands make it grow</Link>
  </p>
)

// No share where the text is the whole reason
function Reason({ advice: { name, share, text } }: { advice: NonNullable<DeepRewards['advice']> }) {
  return (
    <>
      <h2><small>{share === null ? 'What decided it' : <>What hurt most: <span className="num">{share}%</span> of it all</>}</small> {name}</h2>
      <p className="deep-reason">{text}</p>
    </>
  )
}

// Why it went wrong comes before anything else
export function SleeperDefeat({ battle, deep: { advice, learned } }: { battle: BattleView; deep: DeepRewards }) {
  const by = levelsBelow(battle)
  return (
    <div className="result-notes">
      {(advice || by !== null) && (
        <section className="pixel panel deep-advice" aria-label="Why it went wrong" data-testid="deep-advice">
          {by !== null && <TooSmall by={by} />}
          {advice && <Reason advice={advice} />}
        </section>
      )}
      {learned.length > 0 && <Learned lines={learned} />}
    </div>
  )
}
