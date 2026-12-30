import type { Tastes } from '@hollowtide/contracts'
import { rankIcon, uiIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import type { CareAnswer } from './useCare'
import { lessonText } from './words'

export function CareAnswerNotes({ answer, tastes }: { answer: CareAnswer; tastes: Tastes }) {
  const { gained, wish, learned, spent } = answer
  return (
    <ul className="bond-notes" data-testid="care-answer">
      {gained > 0 && <li className="bond-note-gain"><Icon src={rankIcon(3)} /> +{gained} affinity</li>}
      {wish && <li><Icon src={uiIcon('check')} /> A wish came true</li>}
      {learned.map((taste) => <li key={taste}><Icon src={uiIcon('magnifier')} /> {lessonText(tastes, taste)}</li>)}
      {spent && <li><Icon src={uiIcon('clock')} /> That was enough of it for today. The company still counts, just not in numbers.</li>}
    </ul>
  )
}
