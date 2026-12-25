import type { UnitView } from '@hollowtide/contracts'
import { turnsOf } from '../../../lib/game'
import { Tooltip } from '../../../ui/Tooltip'
import { marksOf } from './unitMarks'

const SHOWN = 5

export function Marks({ unit, limit = SHOWN }: { unit: UnitView; limit?: number }) {
  const marks = marksOf(unit)
  const shown = marks.length > limit ? marks.slice(0, limit - 1) : marks
  const rest = marks.slice(shown.length)
  return (
    <span className="marks">
      {shown.map(({ key, icon, label, text, turns, bad }) => (
        <Tooltip key={key} tip={<><b>{label}</b>{turns !== undefined && ` (${turnsOf(turns)})`}<br />{text}</>}>
          <span className="mark" data-bad={bad}>
            <img src={icon} alt={turns ? `${label}, ${turnsOf(turns)}` : label} width={16} height={16} />
            {turns !== undefined && <span aria-hidden>{turns}</span>}
          </span>
        </Tooltip>
      ))}
      {rest.length > 0 && (
        <Tooltip tip={rest.map(({ label }) => label).join(', ')}>
          <span className="mark mark-rest">+{rest.length}</span>
        </Tooltip>
      )}
    </span>
  )
}
