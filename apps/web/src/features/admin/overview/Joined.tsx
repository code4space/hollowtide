import { useState } from 'react'
import type { OverviewView } from '@hollowtide/contracts/admin'
import { Button } from '../../../ui/Button'
import { dayOf } from '../parts/when'

const HIGH = 120
const TICKS = 3

// The next clean number, so the axis reads easily
function topOf(most: number) {
  const step = [1, 2, 5].flatMap((digit) => [1, 10, 100, 1000, 10_000].map((size) => digit * size)).sort((a, b) => a - b).find((each) => each * TICKS >= most) ?? most
  return step * TICKS
}

export function Joined({ days }: { days: OverviewView['joined'] }) {
  const [asTable, setAsTable] = useState(false)
  const [at, setAt] = useState<number | null>(null)
  const top = topOf(Math.max(1, ...days.map(({ count }) => count)))
  const total = days.reduce((sum, { count }) => sum + count, 0)
  const shown = at === null ? null : days[at]

  return (
    <div className="adm-joined">
      <div className="row row-between">
        <p className="muted" aria-live="polite">{shown ? <><strong>{shown.count}</strong> on {dayOf(shown.day)}</> : <><strong>{total}</strong> in {days.length} days</>}</p>
        <Button size="small" weight="quiet" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? 'As a chart' : 'As a table'}</Button>
      </div>
      {asTable ? (
        <div className="adm-scroll adm-days">
          <table className="adm-table" data-plain><thead><tr><th scope="col">Day</th><th scope="col" data-number>New players</th></tr></thead>
            <tbody>{days.map(({ day, count }) => <tr key={day}><td>{dayOf(day)}</td><td data-number>{count}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="adm-chart" style={{ height: HIGH + 24 }} onPointerLeave={() => setAt(null)}>
          {Array.from({ length: TICKS + 1 }, (_, index) => <span key={index} className="adm-line" style={{ bottom: 24 + (HIGH * index) / TICKS }}><b>{(top / TICKS) * index}</b></span>)}
          <ol>
            {days.map(({ day, count }, index) => (
              <li key={day} data-on={index === at || undefined} onPointerEnter={() => setAt(index)}>
                <button type="button" aria-label={`${dayOf(day)}: ${count} new`} onFocus={() => setAt(index)} onBlur={() => setAt(null)}><span style={{ height: (HIGH * count) / top }} /></button>
              </li>
            ))}
          </ol>
          <p className="adm-ends"><span>{dayOf(days[0]!.day)}</span><span>{dayOf(days.at(-1)!.day)}</span></p>
        </div>
      )}
    </div>
  )
}
