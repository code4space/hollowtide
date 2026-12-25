import { useMemo } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useGetAlmanacQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { QueryState } from '../../ui/states'
import { Book } from './book/Book'
import { linkTo, spreadOf, SPREADS } from './chapters'
import { ChapterSpread } from './chapter/ChapterSpread'
import { ContentsSpread } from './contents/ContentsSpread'
import { CreatureSpread } from './creature/CreatureSpread'
import { IndexSpread } from './finder/IndexSpread'
import './book/book.css'

// The same book lies open for both addresses, so opening a driftkin only turns a leaf
export default function AlmanacPage() {
  const query = useGetAlmanacQuery()
  const { id } = useParams()
  const [params] = useSearchParams()
  const from = (useLocation().state as { from?: string } | null)?.from
  const view = query.data
  const entry = useMemo(() => view?.entries.find((one) => one.id === Number(id)), [view, id])

  if (!view) {
    return (
      <Screen title="Almanac" testId="screen-almanac" scene="../book/table" clearScene>
        <QueryState query={query}>{() => null}</QueryState>
      </Screen>
    )
  }

  const spread = entry?.chapter ?? spreadOf(params.get('page'))
  const place = SPREADS.indexOf(spread) + (entry ? (view.entries.indexOf(entry) + 1) / 1000 : 0)
  return (
    <Screen title="Almanac" testId={entry ? 'screen-almanac-page' : 'screen-almanac'} scene="../book/table" clearScene back={entry ? from ?? linkTo(spread) : '/'}>
      <Book spread={spread} place={place} turning={!entry}>
        {entry && <CreatureSpread entry={entry} entries={view.entries} />}
        {!entry && spread === 'contents' && <ContentsSpread view={view} />}
        {!entry && spread === 'index' && <IndexSpread entries={view.entries} />}
        {!entry && spread !== 'contents' && spread !== 'index' && <ChapterSpread key={spread} id={spread} entries={view.entries} />}
      </Book>
    </Screen>
  )
}
