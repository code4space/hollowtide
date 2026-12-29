import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { ReadDialog } from './ReadDialog'
import { useBooks } from './useBooks'

// The way to the shelf from a page about somebody. Gone while there is nothing to read
export function ReadButton({ creature }: { creature: CreatureView }) {
  const { open, owned } = useBooks()
  const [reading, setReading] = useState(false)
  if (!open || (owned === 0 && !reading)) return null
  return (
    <>
      <Button tone="orange" size="small" icon={resourceIcon('log')} disabled={Boolean(creature.awayUntil)} onClick={() => setReading(true)} data-testid="read-to-it">
        Read to it <span className="num" aria-label={`${owned} on the shelf`}>({owned})</span>
      </Button>
      {/* Out of the dark panel, whose colours it would take */}
      {reading && createPortal(<ReadDialog creature={creature} onClose={() => setReading(false)} />, document.body)}
    </>
  )
}
