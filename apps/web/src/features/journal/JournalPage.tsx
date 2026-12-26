import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { JournalView, Resource } from '@hollowtide/contracts'
import { useGetJournalQuery, useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { Button } from '../../ui/Button'
import { Purse } from '../../ui/Purse'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState } from '../../ui/states'
import { TabPanel, Tabs } from '../../ui/Tabs'
import { ErrandsPage, RequestsPage } from './BoardPages'
import { useHush } from '../guide/hush'
import { Gained } from './Gained'
import { firstReadyPage, goalsOn, pageNamed, PAGES, readyOnes, type PageId } from './goals'
import { journalArt } from './journalArt'
import { LessonsPage } from './LessonsPage'
import { Office } from './Office'
import { Joined } from '../bond'
import { Bare, Pencilled } from './parts'
import { StampsPage } from './StampsPage'
import { StoryPage } from './StoryPage'
import { Signature } from './Titles'
import { useClaims } from './useClaims'
import './journal.css'
import './board.css'
import './album.css'

const PAID_IN: Resource[] = ['draw', 'dust', 'shard', 'reed', 'shell', 'pearl', 'moon']
const ON_BOARD: readonly PageId[] = ['side', 'errands']

function Log({ journal, onReset }: { journal: JournalView; onReset: () => void }) {
  const [params, setParams] = useSearchParams()
  const [first] = useState(() => firstReadyPage(journal.goals))
  const page = pageNamed(params.get('tab')) ?? first
  const claims = useClaims()
  const balances = useGetPlayerQuery().data?.balances
  const ready = readyOnes(journal.goals)
  const [newcomer] = claims.joined
  const goals = goalsOn(journal.goals, page)
  useHush(claims.busy || claims.result !== null, 'aside')
  const open = (id: PageId) => setParams({ tab: id }, { replace: true })

  function turn(by: number) {
    audio.play('page')
    open(PAGES[(PAGES.indexOf(page) + by + PAGES.length) % PAGES.length]!.id)
  }
  function claimAll() {
    const name = ready.length > 1 ? 'all' : ready[0]?.id
    void claims.collect(ready, document.querySelector(`[data-testid="claim-${name}"]`))
  }
  useShortcuts({ q: { label: 'Page before', run: () => turn(-1) }, e: { label: 'Next page', run: () => turn(1) } }, { title: 'Journal' })
  useShortcuts({ c: { label: 'Claim everything that is ready', run: claimAll } }, { title: 'Journal', active: ready.length > 0 && !claims.busy })

  return (
    <div className="log" data-page={page.id}>
      <Tabs
        label="Log sections"
        name="log"
        open={page.id}
        onOpen={open}
        items={PAGES.map(({ id, label, kinds }) => ({
          id, label, badge: ready.filter(({ kind }) => kinds.includes(kind)).length, badgeLabel: 'ready to claim', testId: `tab-${id}`,
        }))}
      />
      <TabPanel name="log" open={page.id} className={ON_BOARD.includes(page.id) ? 'log-board' : 'log-book'}>
        <ErrorAlert error={claims.error} />
        {page.id === 'errands' && <ErrandsPage goals={goals} claims={claims} journal={journal} onReset={onReset} />}
        {page.id === 'lessons' && <LessonsPage />}
        {page.empty && page.id !== 'errands' && !goals.length && <Bare text={page.empty} testId="empty-state" picture="bottle" />}
        {goals.length > 0 && page.id === 'story' && <StoryPage goals={goals} claims={claims} />}
        {goals.length > 0 && page.id === 'side' && <RequestsPage goals={goals} claims={claims} />}
        {goals.length > 0 && page.id === 'achievement' && <StampsPage goals={goals} claims={claims} />}
      </TabPanel>
      <footer className="log-counter">
        <div className="log-clutter" aria-hidden>
          {['inkwell', 'buttons'].map((name) => <img key={name} src={journalArt(name)} alt="" data-thing={name} draggable={false} />)}
        </div>
        <Signature journal={journal} />
        {ready.length > 1 && (
          <Button weight="primary" hint="c" disabled={claims.busy} onClick={claimAll} data-testid="claim-all">Claim all {ready.length}</Button>
        )}
        <div className="log-purse">
          {balances && <Purse balances={balances} show={PAID_IN} />}
          <img src={journalArt('pouch')} alt="" data-purse draggable={false} />
        </div>
        <Gained claimed={claims.result} onClose={claims.close} />
      </footer>
      {newcomer && <Joined key={newcomer.id} creature={newcomer} onDone={claims.greet} />}
    </div>
  )
}

const Blank = () => (
  <div className="log" role="status" data-testid="skeleton">
    <span className="sr-only">Loading</span>
    <div className="log-book" data-blank="true">
      {['left', 'right'].map((side) => (
        <div key={side} className="log-page" data-side={side}>
          <Pencilled />
        </div>
      ))}
    </div>
  </div>
)

export default function JournalPage() {
  const query = useGetJournalQuery()
  return (
    <Screen title="Journal" testId="screen-journal" scene={null}>
      <Office />
      <QueryState query={query} skeleton={<Blank />}>
        {(journal) => <Log journal={journal} onReset={query.refetch} />}
      </QueryState>
    </Screen>
  )
}
