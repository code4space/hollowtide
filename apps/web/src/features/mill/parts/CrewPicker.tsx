import { useState } from 'react'
import { PickTile } from '../../roster/PickTile'
import { Tooltip } from '../../../ui/Tooltip'
import { Button } from '../../../ui/Button'
import type { Candidate } from '../candidates'

const SHOWN = 12

interface Props { label: string; candidates: readonly Candidate[]; chosen: string | null; onChoose: (id: string) => void }

// Everybody at home, the best choice first and the busy ones last
export function CrewPicker({ label, candidates, chosen, onChoose }: Props) {
  const [all, setAll] = useState(false)
  const place = candidates.findIndex(({ creature }) => creature.id === chosen)
  const shown = all ? candidates : candidates.slice(0, Math.max(SHOWN, place + 1))
  const rest = candidates.length - shown.length
  return (
    <div className="mill-picker" role="group" aria-label={label}>
      <ul data-testid="mill-picker">
        {shown.map(({ creature, reason, inTeam }) => {
          const tile = <PickTile creature={creature} pressed={creature.id === chosen} disabled={reason !== null} onPick={() => onChoose(creature.id)} testId={`mill-pick-${creature.id}`} />
          return (
            <li key={creature.id} data-busy={reason !== null || undefined}>
              {reason ? <Tooltip tip={reason.text} tap>{tile}</Tooltip> : tile}
              {(reason || inTeam) && <span className="mill-pick-note" aria-hidden={reason !== null}>{reason?.short ?? 'In your team'}</span>}
              {reason && <span className="sr-only">{creature.species.name}: {reason.text}</span>}
            </li>
          )
        })}
      </ul>
      {rest > 0 && <Button weight="quiet" onClick={() => setAll(true)} data-testid="mill-picker-all">Show {rest} more</Button>}
    </div>
  )
}
