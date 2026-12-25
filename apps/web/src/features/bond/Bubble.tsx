import type { ReactNode } from 'react'
import type { SpeciesView } from '@hollowtide/contracts'
import { CreatureImage } from '../../ui/CreatureImage'
import './bubble.css'

interface Props { species: SpeciesView; text: string; busy?: boolean; children?: ReactNode }

// A Familiar and what it makes of things
export const Bubble = ({ species, text, busy = false, children }: Props) => (
  <div className="bond-bubble" data-busy={busy}>
    <span className="bond-bubble-face" aria-hidden>
      <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" />
    </span>
    <div className="bond-bubble-text" role="status" data-testid="bond-bubble">
      <p key={text}>{text}</p>
      {children}
    </div>
  </div>
)
