import type { BossGauge } from '@hollowtide/contracts'
import { statIcon } from '../../../../lib/art'
import type { RowKind } from '../row'

const PICTURE = { attack: 'atk', guard: 'def', skill: 'power', ultimate: 'star' } as const

// One place for each move, filled as the row grows
export function MoveRow({ row: { value, max, label }, kinds }: { row: BossGauge; kinds: RowKind[] }) {
  const heard = kinds.length ? `, ${kinds.join(', ')}` : ''
  return (
    <span className="move-row" role="img" aria-label={`${label}: ${value} of ${max}${heard}`} title={label} data-testid="move-row">
      <small>In a row</small>
      {Array.from({ length: max }, (_, i) => {
        const kind = kinds[i]
        return <i key={i} data-full={i < value}>{kind && <img src={statIcon(PICTURE[kind])} alt="" width={16} height={16} />}</i>
      })}
    </span>
  )
}
