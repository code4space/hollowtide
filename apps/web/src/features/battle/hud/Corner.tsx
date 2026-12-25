import { useAppDispatch, useAppSelector } from '../../../app/store'
import { audio } from '../../../audio/AudioManager'
import { menuIcon, uiIcon } from '../../../lib/art'
import { settingsChanged } from '../../settings/settingsSlice'
import { SPEEDS } from './speeds'

const SPEED_NAMES = { '1x': 'Normal speed', '2x': 'Double speed', skip: 'No animations' }

interface Props {
  busy: boolean
  onForfeit: () => void
  onMenu: () => void
}

export function Corner({ busy, onForfeit, onMenu }: Props) {
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const dispatch = useAppDispatch()
  return (
    <div className="corner">
      <div className="speed-dial" role="group" aria-label="Animation speed">
        {SPEEDS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={speed === option}
            aria-label={SPEED_NAMES[option]}
            onClick={() => {
              audio.play('click')
              dispatch(settingsChanged({ battleSpeed: option }))
            }}
            data-testid={`speed-${option}`}
          >
            {option === 'skip' ? 'Skip' : option}
          </button>
        ))}
      </div>
      <button type="button" className="corner-key" disabled={busy} onClick={onForfeit} aria-label="Forfeit" title="Forfeit" data-testid="forfeit">
        <img src={uiIcon('flag')} alt="" width={24} height={24} />
      </button>
      <button type="button" className="corner-key" onClick={onMenu} aria-label="Battle menu" title="Battle menu" data-testid="battle-menu">
        <img src={menuIcon('settings')} alt="" width={24} height={24} />
      </button>
    </div>
  )
}
