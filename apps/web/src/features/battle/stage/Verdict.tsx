import type { CSSProperties } from 'react'
import type { Frame } from '../frame'
import './verdict.css'

// The word everybody waits for, before the tide takes the stage
export function Verdict({ ending }: { ending: NonNullable<Frame['ending']> }) {
  const word = ending === 'won' ? 'Victory' : 'Defeat'
  return (
    <div className="verdict" data-ending={ending} data-testid="verdict" aria-hidden>
      <p>{[...word].map((letter, i) => <b key={i} style={{ '--nth': i } as CSSProperties}>{letter}</b>)}</p>
      <i className="tide" />
    </div>
  )
}
