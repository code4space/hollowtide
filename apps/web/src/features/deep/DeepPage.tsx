import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import type { DeepView } from '@hollowtide/contracts'
import { useGetDeepQuery, useGetPlayerQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { QueryState } from '../../ui/states'
import { useTeam } from '../roster/team/useTeam'
import { BellLine } from './descent/BellLine'
import { Cavern } from './descent/Cavern'
import { Shore } from './descent/Shore'
import { moodOf } from './sleepers'
import './descent/descent.css'

function Descent({ deep }: { deep: DeepView }) {
  const { sleepers, restless } = deep
  const bell = useRef<HTMLDivElement>(null)
  const { hash } = useLocation()
  const [lead] = useTeam(useGetPlayerQuery().data?.loadout.slice(0, 1) ?? [])

  // Back where you left it, or at the shore
  useLayoutEffect(() => {
    if (!hash) window.scrollTo?.({ top: 0, behavior: 'instant' })
    else document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'center', behavior: 'instant' })
  }, [hash])

  return (
    <div className="descent">
      <Shore deep={deep} />
      <BellLine bell={bell} lead={lead?.data?.species.sprite ?? null} />
      <ol className="caverns" aria-label="Who sleeps here">
        {sleepers.map((sleeper) => <Cavern key={sleeper.id} sleeper={sleeper} mood={moodOf(sleeper, restless)} visitor={bell} />)}
      </ol>
      <footer className="seafloor"><p>The bell goes no further. Something down here does.</p></footer>
    </div>
  )
}

export default function DeepPage() {
  const query = useGetDeepQuery(undefined, { refetchOnMountOrArgChange: true })
  return (
    <Screen title="The Undertow" testId="screen-deep" scene={null} track="undertow">
      <QueryState query={query}>{(deep) => <Descent deep={deep} />}</QueryState>
    </Screen>
  )
}
