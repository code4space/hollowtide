import type { CSSProperties } from 'react'
import { Link, useViewTransitionState } from 'react-router-dom'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { figureOf } from '../../../lib/art'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import { isInColour, isKindred } from '../chapters'
import { Paws } from './Paws'

// Six drawn blots, small to large, see art/book/kin.ts
const blotOf = (id: number, step: number, of: number) => (of === 1 ? 2 : Math.min(2, step)) * 2 + (id % 2)

function Figure({ entry, step, of }: { entry: AlmanacEntry; step: number; of: number }) {
  if (!entry.species) return <span className="family-kin-blot" style={{ '--blot': blotOf(entry.id, step, of) } as CSSProperties} aria-hidden />
  if (!isInColour(entry)) return <img className="family-kin-sketch" src={`/book/pencil/${entry.species.sprite}.png`} alt="" />
  if (entry.chapter === 'sleeper') return <img src={figureOf(entry.species.sprite)} alt="" />
  return <CreatureSprite sprite={entry.species.sprite} view="front" className="family-kin-alive" />
}

const LABELS = { unknown: 'Not met yet', met: 'Met', befriended: 'Befriended' } as const

export function Standing({ entry, step, of }: { entry: AlmanacEntry; step: number; of: number }) {
  const { id, species, state, epithet, rumour } = entry
  const page = `/almanac/${id}`
  const opening = useViewTransitionState(page)
  return (
    <li className="family-kin" data-state={state} data-branch={entry.source === 'branch'}>
      <Link
        className="family-kin-link"
        to={page}
        viewTransition
        aria-label={species ? `${species.name}, ${LABELS[state].toLowerCase()}` : `Not met yet. ${rumour}`}
        data-testid="almanac-entry"
        data-state={state}
      >
        <span className="family-kin-stage" data-kindred={isKindred(entry)} data-opening={opening}><Figure entry={entry} step={step} of={of} /></span>
        <span className="family-kin-words">
          {species
            ? (
                <>
                  {entry.source === 'branch' && <span className="type-label">Another way to grow</span>}
                  <span className="family-kin-name">{species.name}</span>
                  <span className="family-kin-epithet">{epithet}</span>
                  <Paws entry={entry} />
                </>
              )
            : <span className="family-kin-rumour">{rumour}</span>}
        </span>
      </Link>
    </li>
  )
}
