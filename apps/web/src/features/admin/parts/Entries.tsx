import type { AuditEntry } from '@hollowtide/contracts/admin'
import { Changes } from './Changes'
import { Moment } from './Moment'
import { ACTION_NAMES, GRAVE } from './names'
import { PlayerName } from './PlayerName'

export function Entries({ entries, empty, withPlayer = true, exact = true }: { entries: readonly AuditEntry[]; empty: string; withPlayer?: boolean; exact?: boolean }) {
  if (!entries.length) return <p className="adm-empty" data-testid="adm-empty">{empty}</p>
  return (
    <ol className="adm-entries" data-testid="adm-entries">
      {entries.map((entry) => (
        <li key={entry.id} data-grave={GRAVE.includes(entry.action) || undefined} data-action={entry.action}>
          <header>
            <span className="adm-tag">{ACTION_NAMES[entry.action]}</span>
            <strong>{entry.summary}</strong>
          </header>
          <Changes changes={entry.changes} />
          {entry.reason && <p className="adm-why">{entry.reason}</p>}
          <footer>
            <span>{entry.admin}</span>
            {withPlayer && entry.player && <PlayerName player={entry.player} />}
            <Moment at={entry.at} exact={exact} />
            {entry.address && <span>{entry.address}</span>}
          </footer>
        </li>
      ))}
    </ol>
  )
}
