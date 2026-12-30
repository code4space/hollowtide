import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'

interface Props {
  page: number
  pageCount: number
  total: number
  onTurn: (page: number) => void
}

export function Pager({ page, pageCount, total, onTurn }: Props) {
  const [first, last] = [page <= 1, page >= pageCount]

  function turn(to: number) {
    if (to < 1 || to > pageCount) return
    audio.play('page')
    onTurn(to)
  }
  useShortcuts(
    { q: { label: 'Page before', run: () => turn(page - 1) }, e: { label: 'Next page', run: () => turn(page + 1) } },
    { title: 'Collection', active: pageCount > 1 },
  )

  return (
    <nav className="roost-shelf-pager" aria-label="Pages" data-single={pageCount <= 1}>
      <Button tone="orange" disabled={first} icon={uiIcon('chevronLeft')} hint="q" onClick={() => turn(page - 1)} data-testid="page-prev">Before</Button>
      <span className="pill" aria-live="polite">
        {pageCount > 1 && `Page ${page} of ${pageCount}, `}{total === 1 ? '1 Familiar' : `${total} Familiars`}
      </span>
      <Button tone="orange" disabled={last} icon={uiIcon('chevronRight')} hint="e" onClick={() => turn(page + 1)} data-testid="page-next">Next</Button>
    </nav>
  )
}
