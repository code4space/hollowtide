import type { StoryLine } from '@hollowtide/contracts'
import { personOf, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { useLines } from './useLines'
import './reader.css'

interface Props {
  lines: StoryLine[]
  // What the last line leads to
  onEnd?: { label: string; run: () => void }
  large?: boolean
}

export function Reader({ lines, onEnd, large = false }: Props) {
  const { line, index, last, next, again } = useLines(lines)
  if (!line) return null
  const { speaker, portrait, text } = line
  return (
    <div className="reader" data-large={large} data-testid="story">
      <div className="reader-line" key={index} data-spoken={speaker !== null} aria-live="polite">
        {portrait && <img src={personOf(portrait)} alt="" width={96} height={96} />}
        <p>
          {speaker && <strong>{speaker}</strong>}
          {text}
        </p>
      </div>
      {(lines.length > 1 || onEnd) && (
        <div className="reader-foot">
          <span className="reader-pips" aria-hidden>
            {lines.length > 1 && lines.map(({ text: key }, i) => <span key={key} data-on={i <= index} />)}
          </span>
          <span className="sr-only">Line {index + 1} of {lines.length}</span>
          {!last && <Button weight={large ? 'primary' : 'normal'} size={large ? undefined : 'small'} onClick={next} data-focus-first={large || undefined} data-testid="story-next">Next</Button>}
          {last && onEnd && <Button weight="primary" onClick={onEnd.run} data-focus-first data-testid="story-end">{onEnd.label}</Button>}
          {last && !onEnd && <Button weight="quiet" size="small" icon={uiIcon('refresh')} onClick={again} data-testid="story-again">From the start</Button>}
        </div>
      )}
    </div>
  )
}
