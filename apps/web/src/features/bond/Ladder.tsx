import type { AffinityRank, BondStep } from '@hollowtide/contracts'
import { bondIcon, rankIcon, uiIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { hintOf } from './words'
import './ladder.css'

const Gifts = ({ gifts }: Pick<BondStep, 'gifts'>) => (
  <ul className="bond-rung-gifts">
    {gifts.map(({ kind, name, text }) => (
      <li key={kind}>
        <Icon src={bondIcon(kind)} />
        <p><b>{name}.</b> {text}</p>
      </li>
    ))}
  </ul>
)

// What is behind you folds away
const Passed = ({ gifts }: Pick<BondStep, 'gifts'>) => (
  <details className="bond-rung-past">
    <summary>{gifts.map(({ name }) => name).join(', ')}</summary>
    <Gifts gifts={gifts} />
  </details>
)

function Rung({ step: { rank, name, at, reached, gifts }, now }: { step: BondStep; now: boolean }) {
  return (
    <li className="bond-rung" data-reached={reached} aria-current={now ? 'step' : undefined} data-testid={`rung-${rank}`}>
      <Icon src={rankIcon(rank)} size={48} />
      <div>
        <h3>
          {name}
          <span>{now ? 'You are here' : reached ? null : <><Icon src={uiIcon('lock')} size={16} /> At {at} affinity</>}</span>
        </h3>
        {reached && gifts.length > 0 && (now ? <Gifts gifts={gifts} /> : <Passed gifts={gifts} />)}
        {reached && !gifts.length && <p className="bond-rung-hint">Everybody starts here.</p>}
        {!reached && <p className="bond-rung-hint">{hintOf(gifts.map(({ kind }) => kind))}</p>}
      </div>
    </li>
  )
}

export const Ladder = ({ ladder, rank }: { ladder: readonly BondStep[]; rank: AffinityRank }) => (
  <ol className="bond-ladder">{ladder.map((step) => <Rung key={step.rank} step={step} now={step.rank === rank} />)}</ol>
)
