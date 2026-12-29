import { useState } from 'react'
import type { LineupsView, StrategyId } from '@hollowtide/contracts'
import { useGetLineupsQuery, type Outlook } from '../../../api/endpoints'
import { usePart } from '../../../audio/usePart'
import { uiIcon } from '../../../lib/art'
import { useBack } from '../../../input'
import { Modal } from '../../../ui/Modal'
import { QueryState, Skeleton } from '../../../ui/states'
import { TabPanel, Tabs, type TabItem } from '../../../ui/Tabs'
import { useCrew } from '../crew/crewContext'
import { DryRunSheet } from './DryRunSheet'
import { IdeasBoard } from './IdeasBoard'
import { Plan } from './Plan'
import { Saved, type Keeping } from './Saved'
import { choicesOf, OWN, sameCrew } from './sides'
import { useKeep } from './useKeep'
import { Versus } from './Versus'
import './ideas.css'

type Tab = 'ideas' | 'versus' | 'saved'
const TABS: TabItem<Tab>[] = [
  { id: 'ideas', label: 'Ideas', icon: uiIcon('compass') },
  { id: 'versus', label: 'Compare', icon: uiIcon('sort') },
  { id: 'saved', label: 'Kept', icon: uiIcon('bookmark') },
]

// Somebody else than who already stands there
function facingYours({ picks, lineups }: LineupsView, team: string[]): string {
  const inOrder = [...picks.map(({ strategy }) => strategy), ...lineups.map(({ strategy }) => strategy)]
  return inOrder.find((id) => lineups.some(({ strategy, members }) => strategy === id && !sameCrew(members.map(({ creatureId }) => creatureId), team))) ?? OWN
}

function Ideas({ view, outlook, onClose }: { view: LineupsView; outlook: Outlook; onClose: () => void }) {
  const { lineup: { team, send }, foes } = useCrew()
  const [tab, setTab] = useState<Tab>('ideas')
  const [opened, setOpened] = useState<StrategyId | null>(null)
  const [last, setLast] = useState<StrategyId | null>(null)
  const [pair, setPair] = useState<[string, string]>(() => [OWN, facingYours(view, team)])
  const [trying, setTrying] = useState<Keeping | null>(null)
  const [keeping, setKeeping] = useState<Keeping | null>(null)
  usePart('plans')
  const keep = useKeep(view, (full) => { setKeeping(full); setTab('saved') })
  const plan = tab === 'ideas' ? view.lineups.find(({ strategy }) => strategy === opened) : undefined
  const choices = choicesOf(view, team)
  useBack(plan ? () => setOpened(null) : null)

  function take(ids: string[], note: string) {
    send({ type: 'set', team: ids }, note)
    onClose()
  }
  function compare(key: string) {
    const facing = choices.find((choice) => choice.key !== key)?.key ?? OWN
    setPair([key, facing])
    setTab('versus')
  }
  function show(next: Tab) {
    setTab(next)
    setOpened(null)
    setKeeping(null)
  }
  const ids = plan?.members.map(({ creatureId }) => creatureId) ?? []
  return (
    <div className="ideas" data-plan={plan !== undefined}>
      {!plan && <Tabs label="Lineups" name="lineups" items={TABS} open={tab} onOpen={show} />}
      {plan && (
        <Plan
          key={plan.strategy}
          lineup={plan}
          isYours={sameCrew(ids, team)}
          onBack={() => setOpened(null)}
          onTake={take}
          onTry={() => setTrying({ name: plan.name, ids })}
          onCompare={() => compare(plan.strategy)}
          onKeep={() => void keep({ name: plan.name, ids })}
        />
      )}
      {!plan && (
        <TabPanel name="lineups" open={tab}>
          {tab === 'ideas' && <IdeasBoard view={view} known={Boolean(foes?.kinds.length)} team={team} last={last} onOpen={(id) => { setOpened(id); setLast(id) }} />}
          {tab === 'versus' && <Versus choices={choices} left={pair[0]} right={pair[1]} outlook={outlook} onPick={(...next) => setPair(next)} onTake={take} />}
          {tab === 'saved' && <Saved saved={view.saved} slots={view.slots} team={team} keeping={keeping} onKept={() => setKeeping(null)} onTake={take} onCompare={(slot) => compare(`saved-${slot}`)} />}
        </TabPanel>
      )}
      {trying && <DryRunSheet name={trying.name} ids={trying.ids} foes={foes} onClose={() => setTrying(null)} />}
    </div>
  )
}

// Eight ways to win with this crew, to read, to compare and to try
export function IdeasSheet({ outlook, onClose }: { outlook: Outlook; onClose: () => void }) {
  const { foes } = useCrew()
  const query = useGetLineupsQuery(outlook)
  return (
    <Modal title="Ways to win" onClose={onClose} width="full" testId="ideas-sheet">
      <p className="ideas-lead">{foes?.kinds.length ? <><b>{foes.title}.</b> Every plan is made from your own crew. Take one, or borrow a thought from it.</> : 'Every plan is made from your own crew. Take one, or borrow a thought from it.'}</p>
      <QueryState query={query} skeleton={<Skeleton height={150} count={3} />}>{(view) => <Ideas view={view} outlook={outlook} onClose={onClose} />}</QueryState>
    </Modal>
  )
}
