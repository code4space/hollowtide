import type { ReactNode } from 'react'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { uiIcon } from '../../../lib/art'

export type Way = 'up' | 'down'
export interface Column<Row, Sort extends string = never> { id: string; label: string; show: (row: Row) => ReactNode; number?: boolean; sort?: Sort; lead?: boolean }
interface Props<Row, Sort extends string> {
  label: string
  rows: readonly Row[]
  columns: readonly Column<Row, Sort>[]
  keyOf: (row: Row) => string | number
  empty: string
  sorted?: { by: Sort; way: Way; onSort: (by: Sort, way: Way) => void }
  busy?: boolean
  testId?: string
}

// Becomes a pile of cards where there is no room for columns
export function Table<Row, Sort extends string = never>({ label, rows, columns, keyOf, empty, sorted, busy = false, testId }: Props<Row, Sort>) {
  if (!rows.length) return <p className="adm-empty" data-testid="adm-empty">{empty}</p>
  return (
    <div className="adm-scroll" data-busy={busy}>
      <table className="adm-table" aria-label={label} aria-busy={busy} data-testid={testId}>
        <thead>
          <tr>
            {columns.map(({ id, label: head, number, sort }) => {
              const on = sort !== undefined && sorted?.by === sort
              return (
                <th key={id} scope="col" data-number={number} aria-sort={on ? (sorted.way === 'up' ? 'ascending' : 'descending') : undefined}>
                  {sort && sorted ? (
                    <button type="button" onClick={() => sorted.onSort(sort, on && sorted.way === 'down' ? 'up' : 'down')}>
                      {head}
                      <Icon src={uiIcon(on ? (sorted.way === 'up' ? 'chevronUp' : 'chevronDown') : 'sort')} size={16} />
                    </button>
                  ) : head}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyOf(row)}>
              {columns.map(({ id, label: head, show, number, lead }) => <td key={id} data-label={head} data-number={number} data-lead={lead}>{show(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface PagerProps { page: number; pageCount: number; total: number; one: string; many?: string; onPage: (page: number) => void }
export function Pager({ page, pageCount, total, one, many = `${one}s`, onPage }: PagerProps) {
  return (
    <nav className="adm-pager" aria-label="Pages">
      <p className="muted" data-testid="adm-total">{total.toLocaleString('en')} {total === 1 ? one : many}</p>
      {pageCount > 1 && (
        <div>
          <Button size="small" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Page before" data-testid="adm-before"><Icon src={uiIcon('chevronLeft')} size={16} /></Button>
          <span>Page {page} of {pageCount}</span>
          <Button size="small" disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page" data-testid="adm-next"><Icon src={uiIcon('chevronRight')} size={16} /></Button>
        </div>
      )}
    </nav>
  )
}
