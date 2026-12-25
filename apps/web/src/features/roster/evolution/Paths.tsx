import type { Balances, CreatureView, EvolutionPathView } from '@hollowtide/contracts'
import { PathCard } from './PathCard'
import { Portrait } from './Portrait'
import './paths.css'

interface Props {
  creature: CreatureView
  balances: Balances | undefined
  onOpen: (path: EvolutionPathView) => void
}

export function Paths({ creature: { species, evolutions, wins }, balances, onOpen }: Props) {
  if (evolutions.length === 0) {
    return (
      <section className="evo-paths-none" aria-labelledby="paths-title">
        <Portrait species={species} id={species.id} />
        <h2 id="paths-title">This is who it is</h2>
        <p>{species.name} has no path left to walk. {wins > 0 ? 'What you did together stays with it.' : 'It is already where it wanted to be.'}</p>
      </section>
    )
  }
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
