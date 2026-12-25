import type { BattleView } from '@hollowtide/contracts'
import { elementIcon, menuIcon, uiIcon, weatherIcon } from '../../../lib/art'
import { MODE_NAMES } from '../../../lib/game'
import { Tooltip } from '../../../ui/Tooltip'
import { TeamBonuses } from './TeamBonuses'

// Round, sky and tide: what holds for everybody
export function Chips({ battle, roundLimit }: { battle: BattleView; roundLimit?: number }) {
  const { round, mode, weather, pressure, teamBonuses } = battle
  return (
    <div className="chips">
      <p className="chip chip-round">
        <strong>Round {Math.max(1, round)}{roundLimit && `/${roundLimit}`}</strong>
        {mode !== 'normal' && <small>{MODE_NAMES[mode]}</small>}
      </p>
      {weather && (
        <Tooltip tip={<><b>{weather.name}</b><br />{weather.description}</>}>
          <button type="button" className="chip chip-weather" data-testid="weather-chip">
            <img src={weatherIcon(weather.id)} alt="" width={32} height={32} />
            <span className="chip-text">
              <strong>{weather.name}</strong>
              <small>
                {weather.elements.map((element) => <img key={element} src={elementIcon(element)} alt="" width={16} height={16} />)}
                {weather.roundsLeft}<span className="chip-word">{weather.roundsLeft === 1 ? 'round left' : 'rounds left'}</span>
              </small>
            </span>
          </button>
        </Tooltip>
      )}
      {pressure > 0 && (
        <Tooltip tip={`In a long battle every hit grows. Now ${pressure}% more damage for both sides.`}>
          <button type="button" className="chip chip-tide" data-testid="pressure-chip">
            <img src={uiIcon('tideGauge')} alt="" width={24} height={24} />
            <span className="chip-text"><strong>+{pressure}%</strong><small>The tide is rising</small></span>
          </button>
        </Tooltip>
      )}
      {teamBonuses.length > 0 && (
        <Tooltip tip={<TeamBonuses labels={teamBonuses} />}>
          <button type="button" className="chip chip-team" aria-label={`Team bonuses: ${teamBonuses.join(', ')}`}>
            <img src={menuIcon('team')} alt="" width={24} height={24} />
            {teamBonuses.length}
          </button>
        </Tooltip>
      )}
    </div>
  )
}
