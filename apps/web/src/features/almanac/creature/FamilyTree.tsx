import type { CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { AlmanacBranch } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import { growTree, type Twig } from './tree'

function Face({ species, state, current }: Twig) {
  return (
    <>
      <span className="twig-face" data-state={state}>
        {species ? <img src={iconOf(species.sprite)} alt="" /> : <b aria-hidden>?</b>}
      </span>
      <span className="twig-name">{species?.name ?? 'Unknown'}</span>
      {current && <span className="sr-only">, this page</span>}
    </>
  )
}

export function FamilyTree({ family }: { family: readonly AlmanacBranch[] }) {
  const twigs = growTree(family)
  const { state } = useLocation()
  const whispers = twigs.filter(({ species, whisper }) => !species && whisper)
  return (
    <section className="passage">
      <h3>Family</h3>
      <ol className="tree" style={{ '--columns': Math.max(...twigs.map(({ column }) => column)) + 1 } as CSSProperties} data-testid="almanac-family">
        {twigs.map((twig) => (
          <li key={twig.id} className="twig" data-current={twig.current} data-drop={twig.drop > 0} data-root={twig.column === 0} style={{ gridColumn: twig.column + 1, gridRow: twig.row + 1, '--drop': twig.drop } as CSSProperties}>
            {twig.current || !twig.species
              ? <span className="twig-body" aria-current={twig.current ? 'page' : undefined}><Face {...twig} /></span>
              : <Link className="twig-body" to={`/almanac/${twig.id}`} state={state} replace><Face {...twig} /></Link>}
          </li>
        ))}
      </ol>
      {whispers.map(({ id, whisper }) => <p key={id} className="tree-whisper">{whisper}</p>)}
    </section>
  )
}
