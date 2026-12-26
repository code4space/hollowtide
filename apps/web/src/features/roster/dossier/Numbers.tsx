import type { CreatureView, LookView, Stats } from '@hollowtide/contracts'
import { statIcon, uiIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Icon } from '../../../ui/Icon'
import { signed } from './shiftArt'
import { STAT_NAMES, STAT_ORDER, trendOf } from '../creature/temperament'
import './dossier.css'

export type Figures = LookView['numbers']
interface Props {
  creature: CreatureView
  figures: Figures
  // Somebody to hold it against
  other?: { name: string; stats: Stats }
}

const Gap = ({ value }: { value: number }) => (
  <span className="roost-gap" data-way={value > 0 ? 'up' : value < 0 ? 'down' : 'same'}>{value === 0 ? 'same' : signed(value)}</span>
)

// Each bar ends where the best of your own would stand
export function Numbers({ creature: { temperament }, figures: { level, stats, best }, other }: Props) {
  return (
    <>
      <dl className="roost-numbers" data-compared={other !== undefined}>
        {STAT_ORDER.map((stat) => {
          const [trend, top] = [trendOf(temperament, stat), stats[stat] >= best[stat]]
          return (
            <div key={stat}>
              <dt><Icon src={statIcon(stat)} />{STAT_NAMES[stat]}</dt>
              <dd>
                <Bar label={STAT_NAMES[stat]} value={stats[stat]} max={Math.max(best[stat], stats[stat])} ticks={0} size="small" />
                <b className="num">{stats[stat]}</b>
                {other ? <Gap value={stats[stat] - other.stats[stat]} /> : (
                  <span className="roost-number-note">
                    {top ? <><Icon src={uiIcon('trophyGold')} size={16} />best</> : trend && (trend === 'up' ? 'raised' : 'lowered')}
                  </span>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      <p className="roost-fine">{other ? `Beside ${other.name}. ` : ''}A full bar is the best you have at level {level}.</p>
    </>
  )
}
