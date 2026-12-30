import { Link } from 'react-router-dom'
import type { OverviewView } from '@hollowtide/contracts/admin'
import { menuIcon, uiIcon } from '../../../lib/art'
import { QueryState, Skeleton } from '../../../ui/states'
import { useGetOverviewQuery } from '../api/officeApi'
import { useSelf } from '../api/self'
import { Entries } from '../parts/Entries'
import { PageHead } from '../parts/PageHead'
import { Section } from '../parts/Section'
import { Moment } from '../parts/Moment'
import { PlayerName } from '../parts/PlayerName'
import { Standing } from '../parts/Standing'
import { Table } from '../parts/Table'
import { Joined } from './Joined'

const AGAIN_MS = 60_000

function Tile({ label, value, note, to }: { label: string; value: number; note: string; to: string }) {
  return (
    <Link to={to} className="pixel night adm-tile" data-testid={`adm-tile-${label.toLowerCase().replaceAll(' ', '-')}`}>
      <span>{label}</span>
      <strong>{value.toLocaleString('en')}</strong>
      <small>{note}</small>
    </Link>
  )
}

const Content = ({ view }: { view: OverviewView }) => (
  <>
    <div className="adm-tiles">
      <Tile label="Players" value={view.players} note={`${view.joinedWeek} new this week`} to="/admin/players?sort=joined" />
      <Tile label="Online now" value={view.online} note={`${view.today} today, ${view.week} this week`} to="/admin/players?status=online" />
      <Tile label="Blocked" value={view.blocked} note="Suspended or banned" to={view.blocked ? '/admin/players?status=suspended' : '/admin/players'} />
      <Tile label="Reset codes" value={view.openRecoveries} note="Handed out, not used yet" to="/admin/audit?action=recovery" />
    </div>
    <div className="adm-columns">
      <Section title="New players" icon={uiIcon('chevronUp')}><Joined days={view.joined} /></Section>
      <Section title="Newest" icon={menuIcon('team')}>
        <Table
          label="Newest players" rows={view.newest} keyOf={({ id }) => id} empty="Nobody has registered yet."
          columns={[
            { id: 'name', label: 'Name', lead: true, show: ({ id, username }) => <PlayerName player={{ id, name: username }} /> },
            { id: 'level', label: 'Level', number: true, show: ({ level }) => level },
            { id: 'status', label: 'Status', show: ({ status, online }) => <Standing status={status} online={online} /> },
            { id: 'joined', label: 'Joined', show: ({ createdAt }) => <Moment at={createdAt} /> },
          ]}
        />
      </Section>
    </div>
    <Section title="Last entries in the records" icon={uiIcon('scroll')} aside={<Link to="/admin/audit">All records</Link>}><Entries entries={view.recent} exact={false} empty="Nothing has been changed yet. Every change you make is written down here." /></Section>
  </>
)

export function OverviewPage() {
  const query = useGetOverviewQuery(undefined, { pollingInterval: AGAIN_MS, skipPollingIfUnfocused: true })
  const { name } = useSelf()
  return (
    <>
      <PageHead title="Overview" note={`Good to see you, ${name}. This is how the harbour is doing.`} />
      <QueryState query={query} skeleton={<Skeleton height={140} count={3} />}>{(view) => <Content view={view} />}</QueryState>
    </>
  )
}
