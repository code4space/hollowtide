import { useLayoutEffect, useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import type { CreatureView, EvolveResult } from '@hollowtide/contracts'
import { useEvolveMutation, useGetCreatureQuery, useGetPlayerQuery } from '../../api/endpoints'
import { usePart } from '../../audio/usePart'
import type { Prompt } from '../../life/Familiar'
import type { Reactions } from '../../life/reactions'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { TabPanel, Tabs, type TabItem } from '../../ui/Tabs'
import { BondPanel, useFeature } from '../bond'
import { useShortcuts } from '../../input'
import { Ceremony } from './ceremony/Ceremony'
import { CompareSheet } from './compare/CompareSheet'
import { AbilitiesPanel } from './creature/AbilitiesPanel'
import { Hero } from './creature/Hero'
import { NaturePanel } from './creature/NaturePanel'
import { Choice } from './evolution/Choice'
import { stirringOf } from './evolution/needs'
import { Paths } from './evolution/Paths'
import { shelfStateOf } from './keptScroll'
import './wall.css'

const PAGES = ['bond', 'nature', 'abilities', 'evolution'] as const
type Page = (typeof PAGES)[number]

function usePage(bonding: boolean): [Page, (page: Page) => void] {
  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const open = PAGES.find((page) => page === params.get('page')) ?? 'bond'
  return [open === 'bond' && !bonding ? 'nature' : open, (page) => setParams({ page }, { replace: true, preventScrollReset: true, state })]
}

function Kin({ creature }: { creature: CreatureView }) {
  const balances = useGetPlayerQuery().data?.balances
  const [evolve, evolution] = useEvolveMutation()
  const bonding = useFeature('care')
  const [page, open] = usePage(bonding)
  const [react, setReact] = useState<Prompt | null>(null)
  const reactTo = (kind: Reactions) => setReact((last) => ({ kind, key: Number(last?.key ?? 0) + 1 }))
  const [choosing, setChoosing] = useState<number | null>(null)
  const [comparing, setComparing] = useState(false)
  useShortcuts({ c: { label: 'Compare with another', run: () => setComparing(true) } }, { active: page === 'nature' })
  const [rite, setRite] = useState<{ before: CreatureView; result: EvolveResult | null } | null>(null)

  async function become(targetSpeciesId: number) {
    setChoosing(null)
    setRite({ before: creature, result: null })
    const result = await evolve({ id: creature.id, targetSpeciesId })
    setRite(result.data ? { before: creature, result: result.data } : null)
  }
  function finish() {
    setRite(null)
    open('nature')
    window.scrollTo?.({ top: 0 })
  }

  const items: TabItem<Page>[] = [
    ...(bonding ? [{ id: 'bond', label: 'Bond' } as const] : []),
    { id: 'nature', label: 'Nature' },
    { id: 'abilities', label: 'Abilities' },
    { id: 'evolution', label: 'Evolution', badge: stirringOf(creature) === 'ready' ? creature.evolutions.filter(({ ready }) => ready).length : 0, badgeLabel: 'ready' },
  ]

  return (
    <div className="roost-kin">
      <div className="roost-wall" aria-hidden />
      <Hero creature={creature} react={react} shards={balances?.shard} onReact={reactTo} onStir={page === 'evolution' ? null : () => open('evolution')} />
      <div className="roost-kin-sheet">
        <Tabs name="kin" label={`About ${creature.species.name}`} items={items} open={page} onOpen={open} />
        <TabPanel name="kin" open={page} className="pixel">
          {page === 'bond' && <BondPanel creature={creature} onReact={reactTo} />}
          {page === 'nature' && <NaturePanel creature={creature} onCompare={() => setComparing(true)} />}
          {page === 'abilities' && <AbilitiesPanel creature={creature} balances={balances} onReact={reactTo} />}
          {page === 'evolution' && <Paths creature={creature} balances={balances} onOpen={({ speciesId }) => setChoosing(speciesId)} />}
          <ErrorAlert error={evolution.error} />
        </TabPanel>
      </div>
      {choosing !== null && <Choice creature={creature} balances={balances} first={choosing} onConfirm={become} onClose={() => setChoosing(null)} />}
      {comparing && <CompareSheet first={[creature.id]} onClose={() => setComparing(false)} />}
      {rite && <Ceremony before={rite.before} result={rite.result} onDone={finish} />}
    </div>
  )
}

export default function CreaturePage() {
  const { id = '' } = useParams()
  const creature = useGetCreatureQuery(id)
  const { shelf = '' } = shelfStateOf(useLocation().state)
  usePart('growing')
  // The shelves were scrolled, this page starts at its top
  useLayoutEffect(() => {
    window.scrollTo?.({ top: 0, behavior: 'instant' })
  }, [id])

  return (
    <Screen title={creature.data?.species.name ?? 'Familiar'} back={`/collection${shelf}`} backState={{ back: true }} testId="screen-creature" scene={null}>
      <QueryState query={creature} skeleton={<Skeleton height={300} count={2} />}>
        {(data) => <Kin key={data.id} creature={data} />}
      </QueryState>
    </Screen>
  )
}
