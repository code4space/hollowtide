import type { CSSProperties, ReactNode } from 'react'
import type { Stats } from '@hollowtide/contracts'
import { statIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { STAT_NAMES, STAT_ORDER } from '../creature/temperament'
import { statChange, type ComparablePath } from './compare'

const signed = (gain: number) => (gain > 0 ? `+${gain}` : gain < 0 ? `\u2212${-gain}` : 'same')

interface Props {
  before: Stats
  now: ReactNode
  paths: readonly ComparablePath[]
  chosen: number
  renderFace: (path: ComparablePath) => ReactNode
}

// Every form on one scale, so the bars tell the truth
export function StatCompare({ before, now, paths, chosen, renderFace }: Props) {
  const changes = paths.map(({ changes: { stats } }) => statChange(before, stats))
  return (
    <table className="evo-stat-compare">
      <thead>
        <tr>
          <td />
          <th scope="col">{now}</th>
          {paths.map((path) => <th key={path.speciesId} scope="col" data-chosen={path.speciesId === chosen}>{renderFace(path)}</th>)}
        </tr>
      </thead>
      <tbody>
        {STAT_ORDER.map((stat, row) => {
          const most = Math.max(before[stat], ...changes.map((change) => change[row]!.after))
          const reach = (value: number) => ({ '--reach': `${(value / most) * 100}%` }) as CSSProperties
          return (
            <tr key={stat}>
              <th scope="row"><Icon src={statIcon(stat)} /> <span>{STAT_NAMES[stat]}</span></th>
              <td className="evo-compare-now">{before[stat]}</td>
              {paths.map(({ speciesId }, index) => {
                const { after, gain } = changes[index]![row]!
                return (
                  <td key={speciesId} data-chosen={speciesId === chosen} data-way={gain > 0 ? 'up' : gain < 0 ? 'down' : 'same'}>
                    <span className="evo-compare-values"><strong>{after}</strong> <em>{signed(gain)}</em></span>
                    <span className="evo-compare-bar" aria-hidden>
                      <i style={reach(Math.max(before[stat], after))} />
                      <i style={reach(Math.min(before[stat], after))} />
                    </span>
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
