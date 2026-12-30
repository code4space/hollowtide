import { useState } from 'react'
import type { Balances, CreatureView, EvolutionPathView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { clarityOf } from './great/clarity'
import { GreatPath } from './great/GreatPath'
import { PathCard } from './PathCard'
import { Portrait } from './Portrait'
import { StirringMark } from './StirringMark'
import './paths.css'

interface Props {
  creature: CreatureView
  balances: Balances | undefined
  onOpen: (path: EvolutionPathView) => void
}

function NoPaths({ species, wins }: Pick<CreatureView, 'species' | 'wins'>) {
  return (
    <section className="evo-paths-none" aria-labelledby="paths-title">
      <Portrait species={species} id={species.id} />
      <h2 id="paths-title">This is who it is</h2>
      <p>{species.name} has no path left to walk. {wins > 0 ? 'What you did together stays with it.' : 'It is already where it wanted to be.'}</p>
    </section>
  )
}

// Small and personal changes hang on a rope, side by side
function Rope({ creature: { species, evolutions }, balances, onOpen }: Props) {
  return (
    <section className="evo-paths" data-count={evolutions.length} aria-labelledby="paths-title">
      <h2 id="paths-title" className="sr-only">Where {species.name} could go</h2>
      <div className="evo-paths-root">
        <Portrait species={species} id={species.id} />
        <p>
          <strong>{species.name}</strong>
          {evolutions.length > 1 ? 'could become one of two. What you do together decides.' : 'has one path ahead of it.'}
        </p>
      </div>
      <ul className="evo-paths-fork">
        {evolutions.map((path) => <PathCard key={path.speciesId} path={path} balances={balances} onOpen={() => onOpen(path)} />)}
      </ul>
    </section>
  )
}

const nearest = (paths: readonly EvolutionPathView[]) => paths.toSorted((a, b) => clarityOf(b) - clarityOf(a))[0]!

// One of them is great: each path gets the page to itself
function Waters({ creature, balances, onOpen }: Props) {
  const { species, evolutions } = creature
  const [chosen, setChosen] = useState(() => nearest(evolutions).speciesId)
  const path = evolutions.find(({ speciesId }) => speciesId === chosen) ?? evolutions[0]!
  const look = (speciesId: number) => {
    if (speciesId === path.speciesId) return
    audio.play('select')
    setChosen(speciesId)
  }
  return (
    <section className="evo-waters" aria-labelledby="paths-title">
      <h2 id="paths-title" className={evolutions.length > 1 ? undefined : 'sr-only'}>{evolutions.length > 1 ? `${species.name} can only walk one of these` : `Where ${species.name} could go`}</h2>
      {evolutions.length > 1 && (
        <div className="evo-waters-choice" role="group" aria-label="Which path to look at">
          {evolutions.map(({ speciesId, species: next, needs, ready }) => (
            <button key={speciesId} type="button" aria-pressed={speciesId === path.speciesId} onClick={() => look(speciesId)} data-testid={`look-${speciesId}`}>
              <Portrait species={next} id={speciesId} />
              <span><b>{next?.name ?? 'Somebody new'}</b><small>{needs.filter(({ met }) => met).length} of {needs.length} done</small></span>
              {ready && <StirringMark state="ready" />}
            </button>
          ))}
        </div>
      )}
      {path.trial
        ? <GreatPath key={path.speciesId} creature={creature} path={path} balances={balances} onOpen={() => onOpen(path)} />
        : <ul className="evo-waters-plain"><PathCard key={path.speciesId} path={path} balances={balances} onOpen={() => onOpen(path)} /></ul>}
    </section>
  )
}

export function Paths(props: Props) {
  const { species, evolutions, wins } = props.creature
  if (evolutions.length === 0) return <NoPaths species={species} wins={wins} />
  return evolutions.some(({ trial }) => trial !== null) ? <Waters {...props} /> : <Rope {...props} />
}
