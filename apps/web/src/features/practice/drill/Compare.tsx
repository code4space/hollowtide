import type { CSSProperties } from 'react'
import type { DrillNumber } from '@hollowtide/contracts'

// In a result the first row is what happened, the others what would have
export function Compare({ rows }: { rows: readonly DrillNumber[] }) {
  const most = Math.max(1, ...rows.map(({ value }) => value))
  return (
    <dl className="drill-compare">
      {rows.map(({ label, value }, index) => (
        <div key={label} style={{ '--share': value / most, '--i': index } as CSSProperties}>
          <dt>{label}</dt>
          <dd><i aria-hidden /><b className="num">{value}</b></dd>
        </div>
      ))}
    </dl>
  )
}
