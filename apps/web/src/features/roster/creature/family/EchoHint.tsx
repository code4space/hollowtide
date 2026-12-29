import { useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { Button } from '../../../../ui/Button'
import { FamilySheet } from './FamilySheet'
import { useFamily } from './useFamily'

// How to come by more echoes, said where they are missing
export function EchoHint({ creature }: { creature: CreatureView }) {
  const { family } = useFamily(creature)
  const [open, setOpen] = useState(false)
  return (
    <div className="roost-price-hint" data-testid="echo-hint">
      <p><strong>Every echo counts for the whole family.</strong> You hear more of them when you</p>
      <ul>{(family?.sources ?? []).slice(0, 3).map((source) => <li key={source}>{source.charAt(0).toLowerCase() + source.slice(1)}</li>)}</ul>
      <Button size="small" onClick={() => setOpen(true)}>All about its family</Button>
      {open && <FamilySheet creature={creature} onClose={() => setOpen(false)} />}
    </div>
  )
}
