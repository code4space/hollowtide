import { skipToken } from '@reduxjs/toolkit/query'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { useGetAlmanacPageQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { ErrorState } from '../../../ui/states'
import { Spread } from '../book/Book'
import { besides, isHeardOf } from '../chapters'
import { useAhead } from '../useAhead'
import { Plate } from './Plate'
import { PageNav } from './PageNav'
import { Words } from './Words'
import './creature.css'
import './knowing.css'

export function CreatureSpread({ entry, entries }: { entry: AlmanacEntry; entries: readonly AlmanacEntry[] }) {
  const query = useGetAlmanacPageQuery(entry.id)
  const page = query.currentData
  const { previous, following } = besides(entries, entry.id)
  // The leaves beside this one, so turning is instant
  useGetAlmanacPageQuery(previous ?? skipToken)
  useGetAlmanacPageQuery(following ?? skipToken)
  const navigate = useNavigate()
  const { state } = useLocation()
  const aheadRef = useAhead(entry.id)

  const turn = (way: 'previous' | 'following') => {
    const id = besides(entries, aheadRef.current)[way]
    if (!id) return
    aheadRef.current = id
    audio.play('page')
    void navigate(`/almanac/${id}`, { replace: true, state })
  }
  useShortcuts({
    q: { label: 'Page before', run: () => turn('previous') },
    e: { label: 'Next page', run: () => turn('following') },
  }, { title: 'In the book' })

  return (
    <Spread
      className="creature-page"
      left={(
        <div className="creature-plate">
          <PageNav entry={entry} previous={previous} following={following} onTurn={turn} />
          <Plate key={entry.id} entry={entry} size={page?.size ?? null} />
        </div>
      )}
      right={query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <Words key={entry.id} entry={entry} page={page} family={page?.family.filter(({ id }) => isHeardOf(entries, id)) ?? []} />}
    />
  )
}
