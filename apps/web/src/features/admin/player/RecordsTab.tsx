import { useState } from 'react'
import type { PlayerSheet } from '@hollowtide/contracts/admin'
import { QueryState } from '../../../ui/states'
import { useGetAuditQuery } from '../api/officeApi'
import { Entries } from '../parts/Entries'
import { Pager } from '../parts/Table'
import { Part } from './Part'

export function RecordsTab({ sheet }: { sheet: PlayerSheet }) {
  const [page, setPage] = useState(1)
  const query = useGetAuditQuery({ page, player: sheet.id })
  return (
    <Part title="What the office did here" note="Newest first. Nobody can change or delete these lines.">
      <QueryState query={query}>{({ rows, ...pages }) => <><Entries entries={rows} withPlayer={false} empty="The office has not touched this account yet." /><Pager {...pages} noun={pages.total === 1 ? 'entry' : 'entries'} onPage={setPage} /></>}</QueryState>
    </Part>
  )
}
