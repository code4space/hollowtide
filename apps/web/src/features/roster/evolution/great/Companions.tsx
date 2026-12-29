import type { CreatureView, TrialView } from '@hollowtide/contracts'
import { iconOf, uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { TEAM_SIZE } from '../../../../lib/game'
import { footingOf } from './trialWords'

interface Props { party: readonly CreatureView[]; trial: TrialView; onChoose: () => void }

const Face = ({ creature: { species, level }, trial, leads }: { creature: CreatureView; trial: TrialView; leads: boolean }) => {
  const footing = footingOf(level, trial)
  return (
    <>
      <img src={iconOf(species.sprite)} alt="" draggable={false} />
      <span><b>{species.name}</b><small data-footing={footing}>Level {level}{footing === 'steep' && ', too low'}{leads && <span className="sr-only">, has to be there</span>}</small></span>
    </>
  )
}

// The one it is about, and two who may come along
export const Companions = ({ party, trial, onChoose }: Props) => (
  <div className="evo-party" role="group" aria-label="Who goes to the water">
    <span className="evo-party-one" data-leads><Face creature={party[0]!} trial={trial} leads /></span>
    {Array.from({ length: TEAM_SIZE - 1 }, (_, index) => {
      const friend = party[index + 1]
      return (
        <button key={index} type="button" className="evo-party-one" onClick={onChoose} data-empty={!friend} data-testid={`friend-${index + 1}`}>
          {friend ? <Face creature={friend} trial={trial} leads={false} /> : <><Icon src={uiIcon('plus')} /><span><b>A friend</b><small>choose one</small></span></>}
        </button>
      )
    })}
  </div>
)
