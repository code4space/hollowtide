import type { Balances, CreatureView, EvolutionPathView } from '@hollowtide/contracts'
import { usePart } from '../../../../audio/usePart'
import { Button } from '../../../../ui/Button'
import { TypeBadge } from '../../../../ui/TypeBadge'
import { isComparable } from '../compare'
import { stateOf } from '../needs'
import { clarityOf, sightOf } from './clarity'
import { Pool } from './Pool'
import { Steps } from './Steps'
import { TrialCard } from './TrialCard'
import './great.css'

interface Props { creature: CreatureView; path: EvolutionPathView; balances: Balances | undefined; onOpen: () => void }

// A great change has a page of its own: the water, what is missing, and the trial
export function GreatPath({ creature, path, balances, onOpen }: Props) {
  const { speciesId, species, whisper, needs, trial } = path
  const state = stateOf(path)
  const done = needs.filter(({ met }) => met).length
  const sight = sightOf(path)
  usePart('rites')
  return (
    <article className="evo-great" data-state={state} aria-labelledby={`great-${speciesId}`} data-testid={`path-${speciesId}`}>
      <header className="evo-great-water">
        <Pool species={species} clarity={clarityOf(path)} label={species ? `A shape in still water. ${sight}` : sight} />
        <div className="evo-great-name">
          <p>A great change</p>
          <h3 id={`great-${speciesId}`}>{species?.name ?? 'Somebody new'}</h3>
          {species && <p className="evo-great-kinds">{species.elements.map((element) => <TypeBadge key={element} element={element} />)} <span>{species.role}</span></p>}
        </div>
        <p className="evo-great-sight"><b className="num">{done} of {needs.length}</b> {sight}</p>
      </header>
      <p className="evo-great-whisper">{whisper}</p>
      {state === 'ready' && (
        <div className="evo-great-ready">
          <p><b>Everything is in place.</b> Look at the two side by side before you say yes.</p>
          <Button weight="primary" size="big" onClick={onOpen} data-focus-first data-testid={`evolve-${speciesId}`}>Evolve</Button>
        </div>
      )}
      {/* Whoever may go to the water already sees it first */}
      {trial && state !== 'ready' && !trial.passed && !trial.opensWith && <TrialCard creature={creature} speciesId={speciesId} trial={trial} />}
      <Steps path={path} balances={balances} />
      {trial && (state === 'ready' || trial.passed || trial.opensWith !== null) && <TrialCard creature={creature} speciesId={speciesId} trial={trial} />}
      {state !== 'ready' && isComparable(path) && <Button weight="quiet" onClick={onOpen} data-testid={`compare-${speciesId}`}>Compare the two already</Button>}
    </article>
  )
}
