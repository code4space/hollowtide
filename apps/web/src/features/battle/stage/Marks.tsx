import type { UnitView } from '@hollowtide/contracts'
import { Tooltip } from '../../../ui/Tooltip'
import { extentOf, marksOf, type Mark } from './unitMarks'

const SHOWN = 5

function MarkIcon({ mark }: { mark: Mark }) {
  const { icon, label, text, turns, held, bad } = mark
  const extent = extentOf(mark)
  return (
    <Tooltip tip={<><b>{label}</b>{extent && ` (${extent})`}<br />{text}</>}>
      <span className="mark" data-bad={bad}>
        <img src={icon} alt={extent ? `${label}, ${extent}` : label} width={16} height={16} />
        {held && <b className="mark-held" aria-hidden>{held.count}</b>}
        {turns !== undefined && <span aria-hidden>{turns}</span>}
      </span>
    </Tooltip>
  )
}

export function Marks({ unit, limit = SHOWN }: { unit: UnitView; limit?: number }) {
  const marks = marksOf(unit)
  const shown = marks.length > limit ? marks.slice(0, limit - 1) : marks
  const rest = marks.slice(shown.length)
  return (
    <span className="marks">
      {shown.map((mark) => <MarkIcon key={mark.key} mark={mark} />)}
      {rest.length > 0 && (
        <Tooltip tip={rest.map(({ label }) => label).join(', ')}>
          <span className="mark mark-rest">+{rest.length}</span>
        </Tooltip>
      )}
    </span>
  )
}
