import { Link } from 'react-router-dom'
import type { Balances, EvolutionNeedView, EvolutionPathView, TrialView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../../../api/endpoints'
import { uiIcon, vowIcon } from '../../../../lib/art'
import { Bar } from '../../../../ui/Bar'
import { Icon } from '../../../../ui/Icon'
import { needIcon } from '../needIcon'
import { ownedOf } from '../needs'
import { inOrder, waysTo } from './order'
import './steps.css'

interface StepProps { need: EvolutionNeedView; balances: Balances | undefined; next: boolean; trial: TrialView | null }

function Step({ need, balances, next, trial }: StepProps) {
  const open = useGetPlayerQuery().data?.journey.open ?? []
  const { kind, text, known, progress, target, cost } = need
  const counts = known && target > 1
  return (
    <li data-known={known} data-next={next || undefined} data-testid={`step-${kind}`}>
      <Icon src={!known ? uiIcon('magnifier') : kind === 'trial' && trial ? vowIcon(trial.vow.id) : needIcon(need)} size={48} />
      <div>
        {next && <span className="evo-step-flag">Next</span>}
        <p><span className="sr-only">{known ? 'Still to do: ' : 'A hint: '}</span>{text}</p>
        {counts && <div className="evo-step-count"><Bar label={text} value={progress} max={target} size="small" ticks={0} /><span>{progress} of {target}</span></div>}
        {cost && !counts && <p className="evo-step-owned">You have {ownedOf(need, balances)}</p>}
        {kind === 'trial' && <p className="evo-step-owned">{trial?.opensWith ? `${trial.opensWith} first.` : 'You can go now.'}</p>}
        {known && (
          <p className="evo-step-ways">
            {waysTo(kind, open).map(({ label, to }) => <Link key={label} to={to} replace={to.startsWith('?')} preventScrollReset={to.startsWith('?')}>{label}</Link>)}
          </p>
        )}
      </div>
    </li>
  )
}

// What is missing, the nearest first, and what is done already
export function Steps({ path: { needs, trial }, balances }: { path: EvolutionPathView; balances: Balances | undefined }) {
  const { ahead, done } = inOrder(needs, trial)
  return (
    <div className="evo-steps">
      {ahead.length > 0 && (
        <section aria-labelledby="steps-ahead">
          <h3 id="steps-ahead">What is still missing</h3>
          <ol className="evo-steps-ahead">{ahead.map((need, index) => <Step key={`${need.kind}-${index}`} need={need} balances={balances} next={index === 0} trial={trial} />)}</ol>
        </section>
      )}
      {done.length > 0 && (
        <section aria-labelledby="steps-done">
          <h3 id="steps-done">Done</h3>
          <ul className="evo-steps-done">{done.map((need, index) => <li key={`${need.kind}-${index}`}><Icon src={uiIcon('check')} />{need.text}</li>)}</ul>
        </section>
      )}
    </div>
  )
}
