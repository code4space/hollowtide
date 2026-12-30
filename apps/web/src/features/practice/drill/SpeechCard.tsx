import { useEffect, useId, useRef } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { personOf, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Compare } from './Compare'
import { comparesOf, type Speech } from './useDrill'

interface Props {
  speech: Speech
  isRight: boolean
  onNext: () => void
}

// The second half of a double click must not turn a page
const SETTLE_MS = 250

export function SpeechCard({ speech, isRight, onNext }: Props) {
  const id = useId()
  const card = useRef<HTMLDivElement>(null)
  const since = useRef(0)
  const isPage = speech.kind === 'page'
  const { text } = isPage ? speech.page : speech.result
  const rows = comparesOf(speech)

  useEffect(() => {
    since.current = performance.now()
    audio.play('page', { level: 0.7 })
    card.current?.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true })
  }, [])
  const next = () => {
    if (performance.now() - since.current > SETTLE_MS) onNext()
  }
  useShortcuts({ Enter: next, Space: next })

  return (
    <div ref={card} className="pixel drill-card" role="dialog" aria-labelledby={`${id}-who`} aria-describedby={`${id}-what`} data-kind={speech.kind} data-right={(!isPage && isRight) || undefined} data-testid="drill-card">
      {isPage && speech.page.portrait && <img className="drill-face" src={personOf(speech.page.portrait)} alt="" width={96} height={96} draggable={false} />}
      <div className="drill-words">
        <strong id={`${id}-who`} className="drill-title">
          {!isPage && isRight && <img src={uiIcon('check')} alt="" width={24} height={24} />}
          {isPage ? speech.page.speaker : speech.result.title}
        </strong>
        <p id={`${id}-what`} data-testid="drill-text">{text}</p>
        {rows.length > 0 && <Compare rows={rows} />}
      </div>
      <div className="drill-foot">
        {isPage && speech.of > 1 && <span className="drill-dots" role="img" aria-label={`Page ${speech.at} of ${speech.of}`}>{Array.from({ length: speech.of }, (_, index) => <i key={index} data-on={index < speech.at} />)}</span>}
        <Button weight="primary" onClick={next} data-testid="drill-next">Go on</Button>
      </div>
    </div>
  )
}
