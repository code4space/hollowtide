import type { SleeperStage } from '@hollowtide/contracts'

const DANGER = { low: { level: 1, word: 'a light move' }, medium: { level: 2, word: 'a solid hit' }, high: { level: 3, word: 'a heavy hit' } }

// What the great one itself does on its next turn
export function NextMove({ next: { name, danger, winds } }: { next: NonNullable<SleeperStage['next']> }) {
  const { level, word } = DANGER[danger]
  return (
    <p key={name} className="boss-next" data-danger={danger} data-testid="boss-next">
      <span className="intent-level" aria-hidden>{[1, 2, 3].map((step) => <i key={step} data-on={step <= level} />)}</span>
      <span className="boss-next-words">Next: {winds && 'raises '}<b>{name}</b></span>
      <span className="sr-only">, {word}</span>
    </p>
  )
}
