import type { AccountStatus } from '@hollowtide/contracts'
import type { PlayerSort } from '@hollowtide/contracts/admin'
import { QueryState, Skeleton } from '../../../ui/states'
import { useGetPlayersQuery } from '../api/officeApi'
import { SearchBox, Select } from '../parts/Controls'
import { Moment } from '../parts/Moment'
import { PageHead } from '../parts/PageHead'
import { PlayerName } from '../parts/PlayerName'
import { Standing } from '../parts/Standing'
import { Pager, Table, type Way } from '../parts/Table'
import { useFilters } from '../parts/useFilters'

type Status = AccountStatus | 'online' | 'all'
const STATUSES: { value: Status; label: string }[] = [
  { value: 'all', label: 'Everybody' }, { value: 'online', label: 'Online now' }, { value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }, { value: 'banned', label: 'Banned' },
]
const SORTS: { value: PlayerSort; label: string }[] = [
  { value: 'seen', label: 'Last seen' }, { value: 'joined', label: 'Joined' }, { value: 'level', label: 'Level' }, { value: 'name', label: 'Name' }, { value: 'familiars', label: 'Familiars' },
]

export function PlayersPage() {
  const { read, pick, set, page, turnTo } = useFilters()
  const search = read('search') ?? ''
  const status = pick('status', STATUSES.map(({ value }) => value), 'all')
  const by = pick('sort', SORTS.map(({ value }) => value), 'seen')
  const way = pick<Way>('way', ['up', 'down'], 'down')
  const query = useGetPlayersQuery({ page, search, status: status === 'all' ? undefined : status, sort: by, way })

  return (
    <>
      <PageHead title="Players" note="Everybody who has an account. Pick somebody to see and change their game." />
      <div className="adm-filters">
        <SearchBox label="Search players" value={search} placeholder="Name or player ID" onSearch={(value) => set({ search: value })} testId="adm-search" />
        <Select quiet label="Status" value={status} options={STATUSES} onChange={(value) => set({ status: value === 'all' ? undefined : value })} testId="adm-status" />
        <Select quiet label="Sort by" value={by} options={SORTS} onChange={(sort) => set({ sort, way: sort === 'name' ? 'up' : 'down' })} testId="adm-sort" />
      </div>
      <QueryState query={query} skeleton={<Skeleton height={52} count={8} />}>
        {({ rows, ...pages }) => (
          <section className="pixel panel adm-section">
            <Table
              label="Players" rows={rows} keyOf={({ id }) => id} busy={query.isFetching} testId="adm-players"
              empty={search || status !== 'all' ? 'Nobody fits. Try another name or another status.' : 'Nobody has registered yet.'}
              sorted={{ by, way, onSort: (sort, to) => set({ sort, way: to }) }}
              columns={[
                { id: 'name', label: 'Name', sort: 'name', lead: true, show: ({ id, username }) => <PlayerName player={{ id, name: username }} /> },
                { id: 'status', label: 'Status', show: (line) => <Standing status={line.status} online={line.online} /> },
                { id: 'level', label: 'Level', sort: 'level', number: true, show: ({ level }) => level },
                { id: 'familiars', label: 'Familiars', sort: 'familiars', number: true, show: ({ familiars }) => familiars },
                { id: 'dust', label: 'Dust', number: true, show: ({ dust }) => dust.toLocaleString('en') },
                { id: 'shards', label: 'Shards', number: true, show: ({ shards }) => shards.toLocaleString('en') },
                { id: 'island', label: 'Has reached', show: ({ island }) => island ?? <span className="muted">The beach</span> },
                { id: 'joined', label: 'Joined', sort: 'joined', show: ({ createdAt }) => <Moment at={createdAt} /> },
                { id: 'seen', label: 'Last seen', sort: 'seen', show: ({ lastSeenAt }) => <Moment at={lastSeenAt} /> },
              ]}
            />
            <Pager {...pages} noun={pages.total === 1 ? 'player' : 'players'} onPage={turnTo} />
          </section>
        )}
      </QueryState>
    </>
  )
}
