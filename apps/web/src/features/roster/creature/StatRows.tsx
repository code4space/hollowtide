import type { CreatureView } from '@hollowtide/contracts'
import { statIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Icon } from '../../../ui/Icon'
import { STAT_NAMES, STAT_ORDER, trendOf } from './temperament'

// Only the length of the bars, health runs higher than the rest
const SCALES = { hp: 1400, atk: 600, def: 600, spd: 600 }

export function StatRows({ creature: { stats, temperament } }: { creature: CreatureView }) {
  return (
    <dl className="roost-stat-rows">
      {STAT_ORDER.map((stat) => {
        const trend = trendOf(temperament, stat)
        return (
          <div key={stat} data-trend={trend}>
            <dt><Icon src={statIcon(stat)} /> {STAT_NAMES[stat]}</dt>
            <dd>
              <Bar label={STAT_NAMES[stat]} value={stats[stat]} max={Math.max(SCALES[stat], stats[stat])} ticks={0} />
              <span className="num">{stats[stat]}</span>
              <span className="roost-stat-trend">{trend && <><i aria-hidden />{trend === 'up' ? 'raised' : 'lowered'}</>}</span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
