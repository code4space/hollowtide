import type { Balances, Resource } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { RESOURCE_NAMES } from '../../lib/game'
import { Button } from '../../ui/Button'
import type { LobbyProps } from './lobbyProps'
import './bell.css'

function Prize({ label, prize }: { label: string; prize: Partial<Balances> }) {
  return (
    <p className="prize">
      <b>{label}</b>
      {(Object.entries(prize) as [Resource, number][]).map(([resource, amount]) => (
        <span key={resource}>
          <img src={resourceIcon(resource)} alt={RESOURCE_NAMES[resource]} title={RESOURCE_NAMES[resource]} width={24} height={24} />
          <span className="num">{amount}</span>
        </span>
      ))}
    </p>
  )
}

export function BellPlate({ lobby, ready, actions, onRing }: LobbyProps & { onRing: () => void }) {
  const { rating, record, paidLeft, paidPerDay, searching, prizes } = lobby
  return (
    <section className="bell-plate" aria-labelledby="ranked-title">
      <h2 id="ranked-title">Ranked duel</h2>
      <div className="score">
        <p>Rating <span className="num" data-testid="duel-rating">{rating}</span></p>
        <p>Won <span className="num" data-testid="duel-record">{record.wins}</span></p>
        <p>Lost <span className="num">{record.losses}</span></p>
      </div>
      {searching === null ? (
        <Button weight="primary" size="big" className="bell-go" hint="g" disabled={!ready} onClick={onRing} data-testid="duel-search" data-focus-first>Find a rival</Button>
      ) : (
        <Button tone="dark" size="big" className="bell-go" hint="g" disabled={actions.busy} onClick={() => actions.run(actions.stopSearch())} data-testid="duel-stop" data-focus-first>Stop looking</Button>
      )}
      <div className="prizes">
        <Prize label="Win" prize={prizes.win} />
        <Prize label="Loss" prize={prizes.loss} />
      </div>
      <p className="bell-small">
        You meet a player of your strength. Prizes left today: <b className="num" data-testid="duel-paid">{paidLeft}</b> of {paidPerDay}. Only your first ranked duel with the same rival each day moves your rating and pays a prize.
      </p>
    </section>
  )
}
