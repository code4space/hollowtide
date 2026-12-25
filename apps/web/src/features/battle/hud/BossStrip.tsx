import type { BattleView, BossView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'

const Gauge = ({ value, max }: { value: number; max: number }) => (
  <span className="boss-gauge" role="img" aria-label={`${value} of ${max}`}>
    {Array.from({ length: max }, (_, index) => <i key={index} data-full={index < value} />)}
  </span>
)

export function BossStrip({ boss, onOpen }: { boss: BossView; onOpen: () => void }) {
  return (
    <button type="button" className="boss-strip" data-phase={boss.phase} onClick={onOpen} data-testid="boss-strip">
      <img src={uiIcon('scroll')} alt="" width={24} height={24} />
      <span className="boss-text">
        <strong>{boss.name}{boss.gauge && <Gauge {...boss.gauge} />}</strong>
        <small>{boss.notice}</small>
      </span>
    </button>
  )
}

export function OmenBanner({ battle, onOpen }: { battle: BattleView; onOpen: () => void }) {
  const omen = battle.boss?.omen
  if (!omen) return null
  const lead = battle.units.find((unit) => unit.boss)
  const last = omen.roundsLeft <= 1
  return (
    <div className="omen" data-last={last} role="status" onClick={onOpen} data-testid="omen">
      <p className="omen-count" aria-label={last ? 'Next turn' : `In ${omen.roundsLeft} rounds`}>
        <b>{omen.roundsLeft}</b>
        <small>{last ? 'now!' : 'rounds'}</small>
      </p>
      <div>
        <strong>{omen.name}</strong>
        <p>{omen.text}</p>
        <p className="omen-stop">
          <i aria-hidden />
          Break {lead ? `${lead.name}'s` : 'its'} Guard to stop it
        </p>
      </div>
    </div>
  )
}
