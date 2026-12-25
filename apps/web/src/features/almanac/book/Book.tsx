import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { linkTo, neighbour, type SpreadId } from '../chapters'
import { useAhead } from '../useAhead'
import { Ribbons } from './Ribbons'

interface Props {
  spread: SpreadId
  // Where in the book this lies, a higher number is further to the back
  place: number
  // Q and E turn chapters here, a driftkin turns its own pages
  turning: boolean
  children: ReactNode
}

function useLeaf(place: number) {
  const [leaf, setLeaf] = useState<{ place: number; way: 'on' | 'back' | null }>({ place, way: null })
  if (leaf.place !== place) setLeaf({ place, way: place > leaf.place ? 'on' : 'back' })
  return leaf
}

export function Book({ spread, place, turning, children }: Props) {
  const navigate = useNavigate()
  const leaf = useLeaf(place)
  const first = useRef(true)
  const aheadRef = useAhead(spread)

  // Before the keys look for their place
  useLayoutEffect(() => {
    if (first.current) first.current = false
    else window.scrollTo({ top: 0 })
  }, [place])

  const turn = (step: 1 | -1) => {
    audio.play('page')
    aheadRef.current = neighbour(aheadRef.current, step)
    void navigate(linkTo(aheadRef.current))
  }
  useShortcuts({ q: { label: 'Chapter before', run: () => turn(-1) }, e: { label: 'Next chapter', run: () => turn(1) } }, { title: 'In the book', active: turning })

  return (
    <div className="book">
      <Ribbons open={spread} />
      <div className="book-cover">
        <div className="book-pages" role="tabpanel" id="almanac-panel" aria-labelledby={`almanac-tab-${spread}`}>
          {children}
          {leaf.way && <span key={leaf.place} className="book-leaf" data-way={leaf.way} aria-hidden />}
        </div>
        <span className="book-marker" aria-hidden />
      </div>
    </div>
  )
}

export function Spread({ left, right, className = '' }: { left: ReactNode; right: ReactNode; className?: string }) {
  return (
    <>
      <div className={`book-page ${className}`} data-side="left">{left}</div>
      <div className={`book-page ${className}`} data-side="right">{right}</div>
    </>
  )
}
