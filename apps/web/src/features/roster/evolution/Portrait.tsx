import type { CSSProperties } from 'react'
import type { SpeciesView } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import '../tile.css'
import './portrait.css'

const STRANGERS = 3

// A small painted window, or a dark shape for somebody not met yet
export function Portrait({ species, id }: { species: SpeciesView | null; id: number }) {
  if (!species) return <span className="evo-portrait" data-unknown style={{ '--shape': id % STRANGERS } as CSSProperties} aria-hidden />
  return (
    <span className="tile-art evo-portrait" data-place={species.elements[0]} aria-hidden>
      <img src={iconOf(species.sprite)} alt="" />
    </span>
  )
}
