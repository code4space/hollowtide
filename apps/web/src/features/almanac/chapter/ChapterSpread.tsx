import type { AlmanacChapterId, AlmanacEntry } from '@hollowtide/contracts'
import { Spread } from '../book/Book'
import { familiesOf, type Family } from '../chapters'
import { ChapterHead } from './ChapterHead'
import { FamilyStage } from './FamilyStage'
import './chapter.css'

// The first page also carries the head, so it takes fewer families
const onFirstPage = ({ length }: readonly Family[]) => (length > 3 ? 2 : 1)

export function ChapterSpread({ id, entries }: { id: AlmanacChapterId; entries: readonly AlmanacEntry[] }) {
  const families = familiesOf(entries, id)
  const split = onFirstPage(families)
  const stages = (some: readonly Family[], from: number) => some.map((family, i) => <FamilyStage key={family.id} family={family} chapter={id} order={from + i} close={from > 0 && some.length < 3} />)
  return (
    <Spread
      className="chapter-page"
      left={<><ChapterHead id={id} entries={entries} />{stages(families.slice(0, split), 0)}</>}
      right={<>{stages(families.slice(split), split)}</>}
    />
  )
}
