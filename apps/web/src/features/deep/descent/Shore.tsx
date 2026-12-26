import { Link } from 'react-router-dom'
import type { DeepView } from '@hollowtide/contracts'
import { pressed } from '../../../ui/feel'
import { diveTo } from '../sleepers'
import { Loot } from '../Loot'
import { TimeLeft } from '../TimeLeft'
import { FlagLine, FlagRack } from './FlagRack'

function Notice({ deep: { restless, sleepers } }: { deep: DeepView }) {
  const one = restless && sleepers.find(({ id }) => id === restless.sleeperId)
  if (!restless || !one) return (
    <>
      <h2>Something turns over down there</h2>
      <p>A Sleeper lies under every island, and lately they sleep badly. Go down with three Familiars, find out what it does, and settle it again.</p>
      <p>If it goes wrong you are pulled back up. Nobody is lost, and you keep what you learned.</p>
    </>
  )
  const { twist, done, reward, endsAt } = restless
  const depth = one.depths.find((view) => view.depth === restless.depth)
  return (
    <>
      <p className="pinned-week">This week, <TimeLeft endsAt={endsAt} /></p>
      <h2>{done ? `${one.name} lies still again` : `${one.name} cannot sleep`}</h2>
      <p><strong>{twist.name}.</strong> {twist.text}</p>
      {done ? <p>Settled for this week. Somebody else will turn over soon enough.</p> : (
        <div className="pinned-deal">
          <div><Loot balances={reward} /><p>{depth?.name}, level {depth?.level}</p></div>
          <Link className="btn btn-yellow btn-small" to={diveTo(one.id, 'restless')} onClick={pressed} data-testid="restless-dive">Settle it</Link>
        </div>
      )}
    </>
  )
}

// Dry sand, a winch, and a board with the news
export function Shore({ deep }: { deep: DeepView }) {
  return (
    <header className="shore">
      <div className="shore-picture" aria-hidden><i className="shore-sky" /><i className="shore-rays" /><i className="shore-water" /><i className="shore-bank" data-side="left" /><i className="shore-bank" data-side="right" /><i className="shore-planks" /><i className="shore-jetty" /></div>
      <div className="shore-board">
        <FlagRack deep={deep} />
        <section className="timber recess pinned" data-testid="deep-notice"><Notice deep={deep} /><FlagLine deep={deep} /></section>
      </div>
    </header>
  )
}
