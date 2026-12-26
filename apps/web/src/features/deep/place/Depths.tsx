import { Link } from 'react-router-dom'
import type { DepthView, RestlessView, SleeperView } from '@hollowtide/contracts'
import { counted } from '../../../lib/counted'
import { uiIcon } from '../../../lib/art'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { Loot } from '../Loot'
import { diveTo } from '../sleepers'
import { TimeLeft } from '../TimeLeft'
import '../floats.css'

const Pay = ({ label, balances }: { label: string; balances: DepthView['reward'] }) => (
  <div className="depth-pay"><span className="type-label">{label}</span><Loot balances={balances} /></div>
)
const Brings = ({ depth: { brings, state } }: { depth: DepthView }) => (
  <ul className="depth-brings" data-won={state === 'beaten'} aria-label={state === 'beaten' ? 'Already yours' : 'And you bring back'}>
    {brings.map((gain) => <li key={gain}>{gain}</li>)}
  </ul>
)

function DepthCard({ sleeper: { id }, depth }: { sleeper: SleeperView; depth: DepthView }) {
  const { state, name, level, best, lockedBy, reward, again } = depth
  return (
    <li className="depth-card" data-state={state} data-testid={`depth-${depth.depth}`}>
      <i className="float" aria-hidden />
      <div className="pixel depth-paper">
        <header>
          <h3>{name}</h3>
          <p>Level {level}{state === 'beaten' && best && <>, settled in {counted(best, 'round')}</>}</p>
        </header>
        {state === 'locked' ? <p className="depth-lock"><Icon src={uiIcon('lock')} />{lockedBy}</p> : (
          <>
            <Brings depth={depth} />
            <footer>
              <Pay label={state === 'open' ? 'The first time' : 'Every time'} balances={state === 'open' ? reward : again} />
              <Link className={`btn ${state === 'open' ? 'btn-yellow' : 'btn-white btn-small'}`} to={diveTo(id, depth.depth)} onClick={pressed} data-testid={`choose-${depth.depth}`}>{state === 'open' ? 'Choose who dives' : 'Dive again'}</Link>
            </footer>
          </>
        )}
      </div>
    </li>
  )
}

function RestlessCard({ sleeper, restless: { depth, twist, reward, endsAt } }: { sleeper: SleeperView; restless: RestlessView }) {
  return (
    <li className="depth-card" data-state="restless" data-testid="depth-restless">
      <i className="float" aria-hidden />
      <div className="pixel night depth-paper">
        <header>
          <h3>It cannot sleep: {twist.name}</h3>
          <p>{sleeper.depths.find((view) => view.depth === depth)?.name}, <TimeLeft endsAt={endsAt} /></p>
        </header>
        <p>{twist.text}</p>
        <footer>
          <Pay label="Once this week" balances={reward} />
          <Link className="btn btn-yellow" to={diveTo(sleeper.id, 'restless')} onClick={pressed} data-testid="choose-restless">Settle it</Link>
        </footer>
      </div>
    </li>
  )
}

// One rope, three floats, and what hangs from each
export function Depths({ sleeper, restless }: { sleeper: SleeperView; restless: RestlessView | null }) {
  return (
    <ol className="depth-rope" aria-label="Depths">
      {restless && !restless.done && <RestlessCard sleeper={sleeper} restless={restless} />}
      {sleeper.depths.map((depth) => <DepthCard key={depth.depth} sleeper={sleeper} depth={depth} />)}
    </ol>
  )
}
