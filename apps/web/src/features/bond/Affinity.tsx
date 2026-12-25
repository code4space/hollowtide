import type { BondBrief, BondStep } from '@hollowtide/contracts'
import { rankIcon } from '../../lib/art'
import { Bar } from '../../ui/Bar'
import { Icon } from '../../ui/Icon'
import { CHANGES, HONEST } from './words'

export function Affinity({ bond, ladder }: { bond: BondBrief; ladder: readonly BondStep[] }) {
  const { affinity, rank, rankName, from, next } = bond
  const nextName = ladder.find((step) => step.rank === rank + 1)?.name
  return (
    <section className="bond-affinity" aria-label="Affinity">
      <Icon src={rankIcon(rank)} size={72} />
      <div>
        <h2 data-testid="bond-rank">{rankName}</h2>
        <p>{CHANGES[rank]}</p>
      </div>
      <div className="bond-meter">
        <Bar label="Affinity" value={next === null ? 1 : affinity - from} max={next === null ? 1 : next - from} ticks={next === null ? 1 : 4} color="var(--c-coral-light)" />
        <p>
          <b className="num">{affinity}</b> affinity
          <span>{next === null ? 'There is no higher rank' : `${next - affinity} more to ${nextName ?? 'the next rank'}`}</span>
        </p>
      </div>
      <p className="bond-honest">{HONEST}</p>
    </section>
  )
}
