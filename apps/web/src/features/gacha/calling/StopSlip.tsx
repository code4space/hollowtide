import { useState } from 'react'
import { stanceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import type { Run } from './Mate'
import { Log } from './RunPanel'
import { costWords } from './words'

// Above the belt while somebody waits, so the player takes over from here
export function StopSlip({ run: { end, entries, spent }, onDone }: { run: Run; onDone: () => void }) {
  const [reading, setReading] = useState(false)
  if (!end) return null
  return (
    <>
      <aside className="stop-slip" aria-label="The first mate has stopped" data-testid="stop-slip">
        <Icon src={stanceIcon('mate')} size={32} />
        <p role="alert"><strong>{end.text}</strong> <span>So far {costWords(spent)}.</span></p>
        {entries.length > 1 && <Button size="small" tone="dark" onClick={() => setReading(true)} data-testid="stop-log">Who came</Button>}
        <Button size="small" tone="dark" onClick={onDone} data-testid="stop-done">Fine</Button>
      </aside>
      {reading && <Modal title="Who came" onClose={() => setReading(false)} testId="log-sheet"><Log entries={entries} /></Modal>}
    </>
  )
}
