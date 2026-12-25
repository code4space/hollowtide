import { useEffect, useRef, type ReactNode } from 'react'
import type { TowerView } from '@hollowtide/contracts'
import { prefersReducedMotion } from '../../lib/motion'
import { higherMilestones, storeysOf } from './floors'
import { zoneOf } from './look'
import { StoreyRow } from './StoreyRow'
import './spire.css'

// Height of the first glide, in screens
const RUN_UP = 0.5

interface Props {
  tower: TowerView
  current: number
  // Whoever stands on the current floor
  party: ReactNode
  // Share of the picture above the party
  above?: number
}

export function Spire({ tower, current, party, above = 0.54 }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const seen = useRef(false)
  const storeys = storeysOf(tower, current)
  const top = storeys[0]!.floor
  const higher = higherMilestones(tower, top)

  // Scroll the shaft, never the page
  useEffect(() => {
    const shaft = frame.current
    const row = shaft?.querySelector<HTMLElement>('[data-here="true"]')
    if (!shaft?.scrollTo || !row) return
    const goal = () => row.offsetTop + row.offsetHeight / 2 - shaft.clientHeight * above
    const still = prefersReducedMotion()
    const glide = () => shaft.scrollTo({ top: goal(), behavior: still ? 'auto' : 'smooth' })
    // Arrive from below, like the team
    if (!seen.current && !still) shaft.scrollTo({ top: goal() + shaft.clientHeight * RUN_UP, behavior: 'instant' })
    seen.current = true
    glide()
    window.addEventListener('resize', glide)
    // Late fonts rewrap the rewards
    let gone = false
    if (document.fonts?.status === 'loading') void document.fonts.ready.then(() => { if (!gone) glide() })
    return () => {
      gone = true
      window.removeEventListener('resize', glide)
    }
  }, [above, current])

  return (
    <section className="spire" aria-label="The spire, cut open">
      <div className="spire-shaft" ref={frame} tabIndex={0} role="group" aria-label={`Floors, you are at floor ${current}`} data-own-arrows>
        <div className="spire-world">
          <p className="spire-crown" data-zone={zoneOf(top)}>
            <span>{higher.length ? `Higher still: milestones at ${higher.map(({ floor }) => floor).join(', ')}` : 'The stairs go on'}</span>
          </p>
          <ol>
            {storeys.map((storey) => <StoreyRow key={storey.floor} storey={storey} party={party} />)}
          </ol>
          <div className="spire-water" aria-hidden />
          <span className="spire-mist" aria-hidden />
          <span className="spire-mist" data-late aria-hidden />
          <span className="spire-gull" aria-hidden />
        </div>
      </div>
    </section>
  )
}
