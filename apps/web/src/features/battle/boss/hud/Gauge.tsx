import type { BossGauge } from '@hollowtide/contracts'
import { percentOf } from '../../../../lib/game'

// More than fit side by side become one bar
const COUNTABLE = 12

export function Gauge({ gauge: { value, max, label } }: { gauge: BossGauge }) {
  return (
    <span className="tell-gauge" role="img" aria-label={`${label ? `${label}: ` : ''}${Math.round(value)} of ${Math.round(max)}`}>
      {label && <small>{label}</small>}
      {max > COUNTABLE
        ? <span className="tell-meter"><i style={{ transform: `scaleX(${percentOf(value, max) / 100})` }} /></span>
        : <span className="boss-gauge">{Array.from({ length: max }, (_, i) => <i key={i} data-full={i < value} />)}</span>}
    </span>
  )
}
