import type { AlmanacEntry } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import { chapterOf } from '../chapters'

interface Props {
  entry: AlmanacEntry
  previous: number | null
  following: number | null
  onTurn: (way: 'previous' | 'following') => void
}

export function PageNav({ entry, previous, following, onTurn }: Props) {
  const chapter = chapterOf(entry.chapter)
  return (
    <nav className="page-nav" aria-label="Pages">
      <button type="button" className="page-turn" disabled={!previous} aria-label="Page before" aria-keyshortcuts="q" data-focus-first={!following || undefined} onClick={() => onTurn('previous')} data-testid="almanac-previous">
        <Icon src={uiIcon('chevronLeft')} />
        <KeyHint name="q" />
      </button>
      <span className="page-nav-name">
        <strong>{entry.species?.name ?? 'Not met yet'}</strong>
        <small>{chapter.name}</small>
        <span className="page-nav-place">{chapter.place}</span>
      </span>
      <button type="button" className="page-turn" disabled={!following} aria-label="Next page" aria-keyshortcuts="e" data-focus-first onClick={() => onTurn('following')} data-testid="almanac-next">
        <Icon src={uiIcon('chevronRight')} />
        <KeyHint name="e" />
      </button>
    </nav>
  )
}
