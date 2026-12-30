import { Link, useNavigate, useParams } from 'react-router-dom'
import type { PlayerSheet } from '@hollowtide/contracts/admin'
import { statusOf } from '../../../api/errors'
import { menuIcon, uiIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Icon } from '../../../ui/Icon'
import { EmptyState, QueryState, Skeleton } from '../../../ui/states'
import { TabPanel, Tabs, type TabItem } from '../../../ui/Tabs'
import { useGetPlayerQuery } from '../api/officeApi'
import { Moment } from '../parts/Moment'
import { Standing } from '../parts/Standing'
import { AccountTab } from './account/AccountTab'
import { FamiliarsTab } from './familiars/FamiliarsTab'
import { GameTab } from './GameTab'
import { ProgressTab } from './progress/ProgressTab'
import { PurseTab } from './purse/PurseTab'
import { RecordsTab } from './RecordsTab'

type Tab = 'game' | 'familiars' | 'purse' | 'progress' | 'account' | 'records'
const TABS: TabItem<Tab>[] = [
  { id: 'game', label: 'Game', icon: uiIcon('compass') }, { id: 'familiars', label: 'Familiars', icon: menuIcon('collection') }, { id: 'purse', label: 'Purse', icon: uiIcon('chest') },
  { id: 'progress', label: 'Progress', icon: uiIcon('flag') }, { id: 'account', label: 'Account', icon: uiIcon('lock') }, { id: 'records', label: 'Records', icon: uiIcon('scroll') },
]
const SHEETS: Record<Tab, (props: { sheet: PlayerSheet }) => React.ReactNode> = { game: GameTab, familiars: FamiliarsTab, purse: PurseTab, progress: ProgressTab, account: AccountTab, records: RecordsTab }

function Head({ sheet }: { sheet: PlayerSheet }) {
  return (
    <header className="pixel night panel adm-player" data-testid="adm-player">
      <div>
        <h1 data-testid="adm-player-name">{sheet.username}</h1>
        <Standing status={sheet.status} online={sheet.online} />
      </div>
      <div className="adm-level">
        <p>Level <strong data-testid="adm-player-level">{sheet.level}</strong><span>{sheet.exp.toLocaleString('en')} of {sheet.expToNext.toLocaleString('en')} experience</span></p>
        <Bar kind="exp" value={sheet.exp} max={sheet.expToNext} label="Experience" />
      </div>
      <dl>
        <div><dt>Last seen</dt><dd><Moment at={sheet.lastSeenAt} /></dd></div>
        <div><dt>Joined</dt><dd><Moment at={sheet.createdAt} exact /></dd></div>
        <div className="adm-id"><dt>Player ID</dt><dd><code>{sheet.id}</code></dd></div>
      </dl>
    </header>
  )
}

export function PlayerPage() {
  const { id = '', tab } = useParams()
  const navigate = useNavigate()
  const open = TABS.find((each) => each.id === tab)?.id ?? 'game'
  const query = useGetPlayerQuery(id)
  const Sheet = SHEETS[open]
  const isNobody = [400, 404].includes(Number(statusOf(query.error)))

  return (
    <>
      <p className="adm-way"><Link to="/admin/players"><Icon src={uiIcon('chevronLeft')} size={16} />All players</Link></p>
      {isNobody ? <EmptyState title="Nobody has this ID"><p>The account may have been removed.</p></EmptyState> : (
        <QueryState query={query} skeleton={<Skeleton height={140} count={3} />}>
          {(sheet) => (
            <>
              <Head sheet={sheet} />
              <div>
                <Tabs label="Parts of the file" name="file" items={TABS} open={open} onOpen={(next) => void navigate(`/admin/players/${id}${next === 'game' ? '' : `/${next}`}`, { replace: true })} />
                <TabPanel name="file" open={open} className="pixel panel adm-file"><Sheet key={open} sheet={sheet} /></TabPanel>
              </div>
            </>
          )}
        </QueryState>
      )}
    </>
  )
}
