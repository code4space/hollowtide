import type { AlmanacChapterId, AlmanacEntry } from '@hollowtide/contracts'
import { Diorama, placeOf } from '../../diorama'
import { chapterOf, countsOf } from '../chapters'

export function ChapterHead({ id, entries }: { id: AlmanacChapterId; entries: readonly AlmanacEntry[] }) {
  const { name, place, line } = chapterOf(id)
  const { met, befriended, total, complete } = countsOf(entries, id)
  return (
    <header className="chapter-head" data-element={id}>
      <Diorama element={placeOf(id)} focus="view" className="chapter-picture" />
      <div className="chapter-title">
        <h2>{name}</h2>
        <p className="type-label">{place}</p>
      </div>
      <p className="chapter-line">{line}</p>
      <p className="chapter-count" data-testid="chapter-count">
        <span><strong>{met}</strong> of {total} met</span>
        {id !== 'warden' && <span><strong>{befriended}</strong> befriended</span>}
      </p>
      {complete && <img className="chapter-seal" src={`/book/seal/${id}.png`} alt="Chapter complete" />}
    </header>
  )
}
