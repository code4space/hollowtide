import { useEffect, type RefObject } from 'react'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import type { Answer } from '../useCoveActs'

const READ = 2600
const PER_LETTER = 38

interface Props { answer: Answer; box: RefObject<HTMLDivElement | null>; onEnd: () => void }

export function Bubble({ answer: { text, gained, rankUp }, box, onEnd }: Props) {
  useEffect(() => {
    const timer = setTimeout(onEnd, READ + text.length * PER_LETTER)
    return () => clearTimeout(timer)
  }, [text, onEnd])
  return (
    <div ref={box} className="cove-bubble" role="status" data-testid="cove-bubble">
      <div className="cove-line">
        {text}
        {gained > 0 && <span className="cove-gain"><Icon src={uiIcon('heart')} label="Affinity" />+{gained}</span>}
        {rankUp && <strong className="cove-rank">{rankUp}</strong>}
      </div>
    </div>
  )
}
