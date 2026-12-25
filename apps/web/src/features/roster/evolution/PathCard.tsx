import type { Balances, EvolutionPathView } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { TypeBadge } from '../../../ui/TypeBadge'
import { isComparable } from './compare'
import { Knots } from './Knots'
import { stateOf } from './needs'
import { Portrait } from './Portrait'
import { StirringMark } from './StirringMark'

interface Props {
  path: EvolutionPathView
  balances: Balances | undefined
  onOpen: () => void
}

export function PathCard({ path, balances, onOpen }: Props) {
  const { speciesId, species, whisper, needs } = path
  const state = stateOf(path)
  const open = needs.filter(({ met }) => !met).length
  return (
    <li className="evo-path-card" data-state={state} data-testid={`path-${speciesId}`}>
      <div className="evo-path-face">
        <Portrait species={species} id={speciesId} />
        {state === 'ready' && <StirringMark state="ready" />}
      </div>
      <h3>{species?.name ?? 'Somebody new'}</h3>
      {species && <p className="evo-path-kinds">{species.elements.map((element) => <TypeBadge key={element} element={element} />)} <span>{species.role}</span></p>}
      <p className="evo-path-whisper">{whisper}</p>
      <Knots needs={needs} balances={balances} />
      {state === 'ready'
        ? <Button weight="primary" className="evo-path-go" onClick={onOpen} data-focus-first data-testid={`evolve-${speciesId}`}>Evolve</Button>
        : (
            <p className="evo-path-left">
              {open === 0 ? 'Everything is in place.' : open === 1 ? 'One knot is still open.' : `${open} knots are still open.`}
              {isComparable(path) && <Button weight="quiet" size="small" onClick={onOpen} data-testid={`compare-${speciesId}`}>Compare</Button>}
            </p>
          )}
    </li>
  )
}
