import { useState } from 'react'
import type { VisitorsPage, VisitorView } from '@hollowtide/contracts'
import { useGetVisitorsQuery } from '../../../api/endpoints'
import { iconOf } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { QueryState, Skeleton } from '../../../ui/states'

const FATES: Record<VisitorView['fate'], string> = { joined: 'Joined you', left: 'Went on its way', here: 'Still here' }
const when = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const Tally = ({ tally }: Pick<VisitorsPage, 'tally'>) => (
  <ul className="visitor-tally" aria-label="Guests of each tier">
    {tally.map(({ tier, met, joined }) => (
      <li key={tier}><span className="who-tier" data-tier={tier}>{tier}</span><strong>{met}</strong><small>{joined} joined</small></li>
    ))}
  </ul>
)

const Visitor = ({ visitor: { species, fate, refusals, cameAt } }: { visitor: VisitorView }) => (
  <li className="visitor" data-fate={fate}>
    <img src={iconOf(species.sprite)} alt="" width={48} height={48} loading="lazy" />
    <span className="who-tier" data-tier={species.tier} aria-label={`Tier ${species.tier}`}>{species.tier}</span>
    <strong>{species.name}</strong>
    <span>{FATES[fate]}{refusals > 0 && `, said no ${refusals === 1 ? 'once' : `${refusals} times`}`}</span>
    <time dateTime={cameAt}>{when.format(new Date(cameAt))}</time>
  </li>
)

export function Visitors() {
  const [page, setPage] = useState(1)
  const query = useGetVisitorsQuery(page)
  // Never the rows of another page under this number
  const turning = query.data !== undefined && query.currentData === undefined && query.isFetching
  const visitors = turning ? query : { ...query, data: query.currentData }
  return (
    <QueryState query={visitors}>
      {({ visitors: rows, tally, total, pageCount }) => {
        if (!total) return <p>Nobody has stepped out of the hollow yet. The first page is yours to fill.</p>
        return (
          <>
            <Tally tally={tally} />
            {turning ? <Skeleton height={320} /> : <ol className="visitor-list" data-testid="visitors">{rows.map((visitor) => <Visitor key={visitor.id} visitor={visitor} />)}</ol>}
            {pageCount > 1 && (
              <div className="row row-between">
                <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
                <span className="muted">Page {page} of {pageCount}</span>
                <Button size="small" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Older</Button>
              </div>
            )}
          </>
        )
      }}
    </QueryState>
  )
}
