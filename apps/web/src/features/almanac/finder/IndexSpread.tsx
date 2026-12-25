import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { Spread } from '../book/Book'
import { readFilters, search, writeFilters, type Filters } from '../filters'
import { Finder } from './Finder'
import { IndexRow } from './IndexRow'
import './finder.css'

const NOTHING: Filters = { find: '', state: 'all', chapter: 'all', role: 'all' }

export function IndexSpread({ entries }: { entries: readonly AlmanacEntry[] }) {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const found = useMemo(() => search(entries, readFilters(params)), [entries, params])
  // One step back leaves the index, however much was tried
  const change = (part: Partial<Filters>) => setParams(writeFilters({ ...filters, ...part }), { replace: true, preventScrollReset: true })

  return (
    <Spread
      className="index-page"
      left={<Finder filters={filters} onChange={change} />}
      right={(
        <section aria-label="Found in the almanac">
          <p className="index-count" role="status" data-testid="almanac-found">{found.length === 1 ? '1 entry' : `${found.length} entries`}</p>
          {found.length > 0
            ? <ul className="index-list">{found.map((entry) => <IndexRow key={entry.id} entry={entry} from={`/almanac?${params}`} />)}</ul>
            : (
                <div className="index-empty">
                  <img src="/book/inkblot.png" alt="" />
                  <p>Nothing under that heading. Names only show up here once you have met.</p>
                  <Button onClick={() => change(NOTHING)}>Start over</Button>
                </div>
              )}
        </section>
      )}
    />
  )
}
