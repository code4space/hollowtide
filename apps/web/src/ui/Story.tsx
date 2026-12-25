import type { StoryLine } from '@hollowtide/contracts'
import { personOf } from '../lib/art'
import './story.css'

export function Story({ lines }: { lines: StoryLine[] }) {
  if (!lines.length) return null
  return (
    <div className="story" data-testid="story">
      {lines.map(({ speaker, portrait, text }) => (
        <p key={text} className={speaker ? 'spoken' : 'told'}>
          {portrait && <img src={personOf(portrait)} alt="" width={96} height={96} />}
          <span>
            {speaker && <strong>{speaker}</strong>}
            {text}
          </span>
        </p>
      ))}
    </div>
  )
}
