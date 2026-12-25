import { useState } from 'react'
import type { TideView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { ACT_NAMES } from '../words'

// What the tide brought today
export function TideSign({ tide }: { tide: TideView }) {
  const [open, setOpen] = useState(false)
  useBack(open ? () => setOpen(false) : null)
  return (
    <div className="cove-tide">
      <button type="button" className="btn btn-dark btn-small" aria-expanded={open} onClick={() => { audio.play('page'); setOpen(!open) }} data-guide="cove-tide" data-testid="cove-tide">
        <Icon src={uiIcon('tideGauge')} />
        {tide.name}
      </button>
      {open && (
        <div className="pixel">
          <p>{tide.text}</p>
          {tide.favours.length > 0 && <p><strong>Good day to:</strong> {tide.favours.map((act) => ACT_NAMES[act].toLowerCase()).join(', ')}</p>}
        </div>
      )}
    </div>
  )
}
