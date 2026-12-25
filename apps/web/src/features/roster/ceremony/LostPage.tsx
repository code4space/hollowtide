import { useEffect } from 'react'
import { audio } from '../../../audio/AudioManager'
import type { SpeciesView } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import { prefersReducedMotion } from '../../../lib/motion'
import './lostPage.css'

// Milliseconds until the page lies in the book
const LANDS = 1700

// A hidden form had no page. Its page finds the book by itself
export function LostPage({ species }: { species: SpeciesView }) {
  useEffect(() => {
    if (prefersReducedMotion()) return
    audio.play('page')
    audio.play('page', { delay: 700, pitch: 1.15 })
    audio.play('claim', { delay: LANDS })
  }, [])

  return (
    <section className="evo-lost-page" data-testid="lost-page">
      <div className="evo-lost-book" aria-hidden>
        <span className="evo-lost-leaf"><img src={iconOf(species.sprite)} alt="" /></span>
      </div>
      <div className="pixel evo-lost-words" role="status">
        <h2>A page nobody had written</h2>
        <p>The Almanac kept no place for {species.name}. Now it has one, in your hand.</p>
      </div>
    </section>
  )
}
