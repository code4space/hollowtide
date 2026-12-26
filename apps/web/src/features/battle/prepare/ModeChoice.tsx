import type { ReactNode } from 'react'
import type { ArenaMode } from '@hollowtide/contracts'
import { menuIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

interface Props {
  mode: ArenaMode
  onChange: (mode: ArenaMode) => void
  wagerName?: string
  children?: ReactNode
}

const MODES = [
  { id: 'normal', name: 'Normal', text: 'Nothing is lost on defeat.', icon: menuIcon('arena') },
  { id: 'highStakes', name: 'High Stakes', text: 'Bigger loot. Lose, and your wager is gone for good.', icon: uiIcon('skull') },
] as const

export function ModeChoice({ mode, onChange, wagerName, children }: Props) {
  return (
    <fieldset className="pixel night panel modes">
      <legend className="sr-only">Battle mode</legend>
      <div className="mode-boards">
        {MODES.map(({ id, name, text, icon }) => (
          <label key={id} className="mode" data-danger={id === 'highStakes'}>
            <input type="radio" name="mode" checked={mode === id} onChange={() => onChange(id)} data-testid={`mode-${id}`} />
            <Icon src={icon} size={48} />
            <span>
              <strong>{name}</strong>
              <span>{text}</span>
            </span>
          </label>
        ))}
      </div>
      {mode === 'highStakes' &&
        (wagerName ? (
          <p className="at-stake" role="status">
            At stake: <b>{wagerName}</b>. Lose, forfeit included, and it is gone for good.
          </p>
        ) : (
          <p className="at-stake" role="status">Choose whom to wager, below its name on the stage. It must be close to your strongest member's power.</p>
        ))}
      {children}
    </fieldset>
  )
}
