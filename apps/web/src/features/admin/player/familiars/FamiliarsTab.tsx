import { useState } from 'react'
import type { FamiliarLine, FamiliarsQuery, PlayerSheet } from '@hollowtide/contracts/admin'
import { uiIcon } from '../../../../lib/art'
import { Button } from '../../../../ui/Button'
import { SegmentedControl } from '../../../../ui/SegmentedControl'
import { QueryState, Skeleton } from '../../../../ui/states'
import { useGetFamiliarsQuery } from '../../api/officeApi'
import { useMay } from '../../api/self'
import { SearchBox, Select } from '../../parts/Controls'
import { Moment } from '../../parts/Moment'
import { Pager, Table } from '../../parts/Table'
import { Part } from '../Part'
import { Creature } from './Creature'
import { EditSheet } from './EditSheet'
import { GiveSheet } from './GiveSheet'
import { MoveSheet } from './MoveSheet'

type Open = { sheet: 'give' } | { sheet: 'edit' | 'remove' | 'return'; familiar: FamiliarLine } | null
const SORTS: { value: FamiliarsQuery['sort']; label: string }[] = [{ value: 'power', label: 'Strongest' }, { value: 'level', label: 'Level' }, { value: 'tier', label: 'Tier' }, { value: 'newest', label: 'Newest' }, { value: 'name', label: 'Name' }]

export function FamiliarsTab({ sheet }: { sheet: PlayerSheet }) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<FamiliarsQuery['sort']>('power')
  const [where, setWhere] = useState<'here' | 'away'>('here')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<Open>(null)
  const grants = useMay()('players.grant')
  const query = useGetFamiliarsQuery({ player: sheet.id, page, search, sort, removed: where === 'away' })
  const close = () => setOpen(null)
  const from = <T,>(change: (value: T) => void) => (value: T) => { setPage(1); change(value) }
  const [find] = useState(() => from(setSearch))

  return (
    <Part
      title="Familiars" note={`${sheet.familiars} ${sheet.familiars === 1 ? 'lives' : 'live'} with ${sheet.username}, ${sheet.kinds} different ${sheet.kinds === 1 ? 'kind' : 'kinds'}.`} testId="adm-familiars"
      acts={grants && <Button weight="primary" icon={uiIcon('plus')} onClick={() => setOpen({ sheet: 'give' })} data-testid="give-open">Give a Familiar</Button>}
    >
      <div className="adm-filters">
        <SearchBox label="Search Familiars" value={search} placeholder="Name of a kind" onSearch={find} testId="familiar-search" />
        <Select quiet label="Sort by" value={sort} options={SORTS} onChange={from(setSort)} testId="familiar-sort" />
        <SegmentedControl hideLabel label="Which" value={where} onChange={from(setWhere)} options={[{ value: 'here', label: 'With the player', testId: 'familiars-here' }, { value: 'away', label: 'Taken away', testId: 'familiars-away' }]} />
      </div>
      <QueryState query={query} skeleton={<Skeleton height={52} count={5} />}>
        {({ rows, ...pages }) => (
          <>
            <Table
              label="Familiars" rows={rows} keyOf={({ id }) => id} busy={query.isFetching} testId="familiar-table"
              empty={search ? 'None of that name.' : where === 'away' ? 'Nothing was taken away.' : 'No Familiars yet.'}
              columns={[
                { id: 'name', label: 'Familiar', lead: true, show: (line) => <Creature familiar={line} /> },
                { id: 'level', label: 'Level', number: true, show: ({ level }) => level },
                { id: 'star', label: 'Stars', number: true, show: ({ star }) => star },
                { id: 'ranks', label: 'Ability ranks', show: ({ ranks }) => <span title="Role, element, signature">{ranks.role} / {ranks.element} / {ranks.signature}</span> },
                { id: 'bond', label: 'Bond', show: ({ bond, affinity }) => <>{bond} <span className="muted">{affinity}</span></> },
                { id: 'power', label: 'Power', number: true, show: ({ power }) => power.toLocaleString('en') },
                { id: 'where', label: where === 'here' ? 'Doing' : 'Taken', show: ({ busy, inTeam, removedAt }) => (removedAt ? <Moment at={removedAt} /> : busy ?? (inTeam ? 'In the team' : <span className="muted">At home</span>)) },
                ...(grants ? [{
                  id: 'acts', label: 'Change', show: (familiar: FamiliarLine) => (
                    <span className="adm-acts">
                      {familiar.removedAt ? <Button size="small" onClick={() => setOpen({ sheet: 'return', familiar })} aria-label={`Bring ${familiar.name} back`} data-testid="familiar-return">Bring back</Button> : (
                        <>
                          <Button size="small" onClick={() => setOpen({ sheet: 'edit', familiar })} aria-label={`Change ${familiar.name}`} data-testid="familiar-edit">Change</Button>
                          <Button size="small" tone="red" disabled={Boolean(familiar.busy)} title={familiar.busy ? `It is ${familiar.busy}` : undefined} onClick={() => setOpen({ sheet: 'remove', familiar })} aria-label={`Take ${familiar.name} away`} data-testid="familiar-remove">Take</Button>
                        </>
                      )}
                    </span>
                  ),
                }] : []),
              ]}
            />
            <Pager {...pages} noun={pages.total === 1 ? 'Familiar' : 'Familiars'} onPage={setPage} />
          </>
        )}
      </QueryState>
      {open?.sheet === 'give' && <GiveSheet sheet={sheet} onClose={close} />}
      {open?.sheet === 'edit' && <EditSheet player={sheet} familiar={open.familiar} onClose={close} />}
      {(open?.sheet === 'remove' || open?.sheet === 'return') && <MoveSheet player={sheet} familiar={open.familiar} way={open.sheet} onClose={close} />}
    </Part>
  )
}
