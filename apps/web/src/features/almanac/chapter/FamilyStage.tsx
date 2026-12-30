import type { CSSProperties } from 'react'
import type { AlmanacChapterId } from '@hollowtide/contracts'
import type { Family } from '../chapters'
import { Standing } from './Standing'

const SIZES = ['one', 'one', 'pair'] as const

interface Props {
  family: Family
  chapter: AlmanacChapterId
  order: number
  // Drawn a size larger, where the page has room
  close: boolean
}

export function FamilyStage({ family: { members, torn }, chapter, order, close }: Props) {
  const line = members.filter(({ source }) => source !== 'branch').length || members.length
  const size = SIZES[line] ?? 'line'
  const eldest = members.find(({ species }) => species)?.species?.name
  const ground = { '--ground': `url('/book/ground/${chapter}-${size}.png')`, '--ground-small': `url('/book/ground/${chapter}-small.png')`, '--n': line } as CSSProperties
  return (
    <section className="family" data-size={size} data-close={close} data-side={order % 2 ? 'odd' : 'even'} data-cold={members.every(({ state }) => state === 'unknown')} style={ground} aria-label={eldest ? `${eldest} and family` : 'A family nobody has met'}>
      <ol className="family-line">
        {members.map((entry, step) => <Standing key={entry.id} entry={entry} step={step} of={line} />)}
      </ol>
      {torn && (
        <p className="family-torn" data-testid="almanac-torn">
          <span className="family-corner" aria-hidden />
          <span><strong>A corner is torn off here.</strong> {torn.rumour}</span>
        </p>
      )}
    </section>
  )
}
