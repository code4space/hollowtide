import type { AuditChange } from '@hollowtide/contracts/admin'

const show = (value: AuditChange['before']) => (value === null || value === '' ? 'nothing' : typeof value === 'number' ? value.toLocaleString('en') : value)

export function Changes({ changes }: { changes: readonly AuditChange[] }) {
  if (!changes.length) return null
  return (
    <ul className="adm-changes" data-testid="adm-changes">
      {changes.map(({ what, before, after }) => (
        <li key={what}>
          <span>{what}</span>
          <span className="adm-before">{show(before)}</span>
          <span aria-label="becomes">&rarr;</span>
          <strong>{show(after)}</strong>
        </li>
      ))}
    </ul>
  )
}
