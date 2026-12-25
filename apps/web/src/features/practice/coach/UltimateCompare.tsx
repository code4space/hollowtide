import { useState } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, iconOf } from '../../../lib/art'
import { AIM_NAMES } from '../../battle/deck/cards'
import { friendsIn } from './read'

// All three big moments side by side, before one is chosen
export function UltimateCompare({ battle }: { battle: BattleView }) {
  const able = friendsIn(battle).filter(({ ultimate }) => ultimate)
  const [chosen, setChosen] = useState(battle.activeUnit)
  const unit = able.find(({ id }) => id === chosen) ?? able[0]
  if (!unit?.ultimate) return null
  const { name, element, target, facts } = unit.ultimate

  return (
    <div className="drill-compare">
      <div className="drill-faces" role="group" aria-label="Whose ultimate?">
        {able.map(({ id, name: owner, sprite }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === unit.id}
            onClick={() => {
              audio.play('tick')
              setChosen(id)
            }}
            data-testid={`compare-${id}`}
          >
            <img src={iconOf(sprite)} alt="" width={48} height={48} />
            {owner}
          </button>
        ))}
      </div>
      <div className="drill-ultimate" aria-live="polite">
        <h3>{element && <img src={elementIcon(element)} alt={element} width={16} height={16} />} {name} <small>{AIM_NAMES[target]}</small></h3>
        <ul>{facts.map(({ text }) => <li key={text}>{text}</li>)}</ul>
      </div>
    </div>
  )
}
