import type { Balances, EvolutionPathView } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { TypeBadge } from '../../../ui/TypeBadge'
import { Knots } from '../../roster/evolution/Knots'
import { Portrait } from '../../roster/evolution/Portrait'
import { StirringMark } from '../../roster/evolution/StirringMark'
// The rope and its knots
import '../../roster/evolution/paths.css'

interface Props {
  path: EvolutionPathView
  purse: Balances
  isFirst: boolean
  onOpen: () => void
}

export function Way({ path: { speciesId, species, whisper, needs, ready }, purse, isFirst, onOpen }: Props) {
  return (
    <li className="way" data-ready={ready} data-testid={`way-${speciesId}`}>
      <div className="way-head">
        <span className="way-face"><Portrait species={species} id={speciesId} />{ready && <StirringMark state="ready" />}</span>
        <div>
          <h2>{species?.name}</h2>
          <p className="way-kinds">{species?.elements.map((element) => <TypeBadge key={element} element={element} />)} {species?.role}</p>
        </div>
      </div>
      <p className="way-whisper">{whisper}</p>
      <Knots needs={needs} balances={purse} />
      <Button weight={ready ? 'primary' : 'quiet'} onClick={onOpen} data-focus-first={(ready && isFirst) || undefined} data-testid={`open-${speciesId}`}>{ready ? 'Look closer' : 'Compare already'}</Button>
    </li>
  )
}
