import { useState } from 'react'
import type { Element } from '@hollowtide/contracts'
import { Match } from './Match'
import { Wheel } from './Wheel'
import { saidOf } from './words'
import './elements.css'

// Wheel and demonstration, on its own page and over a fight
export function ElementSchool({ first = 'tide' }: { first?: Element }) {
  const [chosen, setChosen] = useState<Element>(first)
  return (
    <div className="school">
      <div className="school-wheel">
        <Wheel chosen={chosen} onChoose={setChosen} />
        <p className="school-said" role="status" data-testid="wheel-said">{saidOf(chosen)}</p>
      </div>
      <Match key={chosen} attack={chosen} />
    </div>
  )
}
