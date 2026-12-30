import type { AdminAction } from '@hollowtide/contracts/admin'
import { Button } from '../../../ui/Button'
import { Field } from '../../../ui/Field'
import { QueryState, Skeleton } from '../../../ui/states'
import { useGetAuditQuery } from '../api/officeApi'
import { SearchBox, Select } from '../parts/Controls'
import { Entries } from '../parts/Entries'
import { ACTION_NAMES } from '../parts/names'
import { PageHead } from '../parts/PageHead'
import { Pager } from '../parts/Table'
import { useFilters } from '../parts/useFilters'

const ACTIONS = Object.keys(ACTION_NAMES) as AdminAction[]
const OPTIONS: { value: AdminAction | 'all'; label: string }[] = [{ value: 'all', label: 'Every action' }, ...ACTIONS.map((value) => ({ value, label: ACTION_NAMES[value] }))]
const FILTERS = ['player', 'admin', 'action', 'from', 'to'] as const
const dayIn = (text: string | undefined) => (text && /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : undefined)

export function AuditPage() {
  const { read, pick, set, page, turnTo } = useFilters()
  const action = pick('action', OPTIONS.map(({ value }) => value), 'all')
  const [from, to] = [dayIn(read('from')), dayIn(read('to'))]
  const query = useGetAuditQuery({ page, player: read('player'), admin: read('admin'), action: action === 'all' ? undefined : action, from, to })
  const isFiltered = FILTERS.some((name) => read(name))

  return (
    <>
      <PageHead title="Records" note="Every change the office made, with who, what and why. Nobody can change or delete a line, not even you." />
      <div className="adm-filters" data-testid="audit-filters">
        <SearchBox label="Player" value={read('player') ?? ''} placeholder="Player name or ID" onSearch={(player) => set({ player })} testId="audit-player" />
        <SearchBox label="Administrator" value={read('admin') ?? ''} placeholder="Administrator" onSearch={(admin) => set({ admin })} testId="audit-admin" />
        <Select quiet label="Action" value={action} options={OPTIONS} onChange={(value) => set({ action: value === 'all' ? undefined : value })} testId="audit-action" />
        <Field name="from" label="From" type="date" value={from ?? ''} max={to} onChange={(event) => set({ from: event.target.value })} />
        <Field name="to" label="To" type="date" value={to ?? ''} min={from} onChange={(event) => set({ to: event.target.value })} />
        {isFiltered && <Button size="small" weight="quiet" onClick={() => set(Object.fromEntries(FILTERS.map((name) => [name, undefined])))} data-testid="audit-clear">Clear filters</Button>}
      </div>
      <QueryState query={query} skeleton={<Skeleton height={90} count={5} />}>
        {({ rows, ...pages }) => (
          <section className="pixel panel adm-section" aria-busy={query.isFetching}>
            <Entries entries={rows} empty={isFiltered ? 'No entry fits these filters.' : 'Nothing has been changed yet.'} />
            <Pager {...pages} noun={pages.total === 1 ? 'entry' : 'entries'} onPage={turnTo} />
          </section>
        )}
      </QueryState>
    </>
  )
}
