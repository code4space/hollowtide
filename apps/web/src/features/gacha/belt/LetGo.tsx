import { useEffect, useState } from 'react'
import type { EncounterView } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { Button } from '../../../ui/Button'

// A double click must not send a rare guest away
const ARMS_AFTER = 600
const ASKS_FOR = 8000

interface Props { guest: EncounterView; onStay: () => void; onGo: () => void }

export function LetGo({ guest: { species: { name } }, onStay, onGo }: Props) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const arming = setTimeout(() => setArmed(true), ARMS_AFTER)
    const ending = setTimeout(onStay, ASKS_FOR)
    return () => { clearTimeout(arming); clearTimeout(ending) }
  }, [onStay])
  useBack(onStay)
  return (
    <>
      <div className="let-go" role="alertdialog" aria-label="Before you search again">
        <p><strong>Let {name} go?</strong> A new search sends it on its way, and it leaves no trail.</p>
        <Button tone="red" size="small" disabled={!armed} onClick={onGo} data-testid="let-go">Let go</Button>
      </div>
      {/* Lies where the search was pressed */}
      <div className="belt-side">
        <Button weight="primary" className="stay-plate" onClick={onStay} data-focus-first data-testid="stay">Stay</Button>
      </div>
    </>
  )
}
