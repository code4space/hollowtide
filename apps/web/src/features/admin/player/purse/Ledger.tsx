import { useState } from 'react'
import type { Resource } from '@hollowtide/contracts'
import type { Catalogue } from '@hollowtide/contracts/admin'
import { resourceIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { QueryState } from '../../../../ui/states'
import { useGetLedgerQuery } from '../../api/officeApi'
import { Select } from '../../parts/Controls'
import { Moment } from '../../parts/Moment'
import { Pager, Table } from '../../parts/Table'
import { Part } from '../Part'

export function Ledger({ player, resources }: { player: string; resources: Catalogue['resources'] }) {
  const [page, setPage] = useState(1)
  const [resource, setResource] = useState<Resource | 'all'>('all')
  const query = useGetLedgerQuery({ player, page, resource: resource === 'all' ? undefined : resource })
  const names = new Map(resources.map(({ id, name }) => [id, name]))
  return (
    <Part
      title="Where it came from and went" testId="adm-ledger"
      acts={<Select quiet label="Only" value={resource} options={[{ value: 'all' as const, label: 'Everything' }, ...resources.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(value) => { setPage(1); setResource(value) }} testId="ledger-resource" />}
    >
      <QueryState query={query}>
        {({ rows, ...pages }) => (
          <>
            <Table
              label="Ledger" rows={rows} keyOf={({ id }) => id} busy={query.isFetching} empty="Nothing came or went yet."
              columns={[
                { id: 'what', label: 'What', lead: true, show: (line) => <span className="adm-with"><Icon src={resourceIcon(line.resource)} />{names.get(line.resource)}</span> },
                { id: 'delta', label: 'Amount', number: true, show: ({ delta }) => <strong data-way={delta > 0 ? 'in' : 'out'}>{delta > 0 ? '+' : ''}{delta.toLocaleString('en')}</strong> },
                { id: 'source', label: 'Because of', show: ({ source }) => source },
                { id: 'at', label: 'When', show: ({ at }) => <Moment at={at} exact /> },
              ]}
            />
            <Pager {...pages} noun={pages.total === 1 ? 'line' : 'lines'} onPage={setPage} />
          </>
        )}
      </QueryState>
    </Part>
  )
}
