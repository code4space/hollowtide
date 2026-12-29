import type { CreatureView } from '@hollowtide/contracts'
import { masteryIcon, originIcon, uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { ORIGINS } from './origins'
import './family.css'

// Where it comes from, and the crest of its family
interface Props { creature: Pick<CreatureView, 'origin' | 'mastery'>; onFamily: () => void }

export function Marks({ creature: { origin, mastery: { rank, echoes } }, onFamily }: Props) {
  return (
    <div className="roost-marks">
      {origin && (
        <p className="roost-mark" data-origin={origin} data-testid="origin">
          <Icon src={originIcon(origin)} size={48} />
          <span><b>{ORIGINS[origin].name}</b><small>{ORIGINS[origin].text}</small></span>
        </p>
      )}
      <button type="button" className="roost-mark" onClick={onFamily} data-testid="open-family">
        <Icon src={masteryIcon(rank)} size={48} />
        <span><b>Its family</b><small>{rank === 0 ? 'No crest yet' : `Crest ${rank} of 5`}, {echoes} {echoes === 1 ? 'echo' : 'echoes'} {rank === 0 ? 'heard' : 'left'}</small></span>
        <Icon src={uiIcon('chevronRight')} />
      </button>
    </div>
  )
}
