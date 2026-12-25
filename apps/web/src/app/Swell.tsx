import { useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { prefersReducedMotion } from '../lib/motion'
import { passageBetween, type Passage } from './passage'
import './swell.css'

interface Trip { pathname: string; way: Passage; count: number }

// A wave crosses the new page, which is ready to use below it
export function Swell() {
  const { pathname } = useLocation()
  const popped = useNavigationType() === 'POP'
  const [trip, setTrip] = useState<Trip>({ pathname, way: null, count: 0 })
  if (trip.pathname !== pathname) setTrip({ pathname, way: passageBetween(trip.pathname, pathname, popped), count: trip.count + 1 })
  if (!trip.way || prefersReducedMotion()) return null

  return (
    <div key={trip.count} className="swell" data-way={trip.way} aria-hidden data-testid="swell" onAnimationEnd={() => setTrip({ ...trip, way: null })}>
      <i />
    </div>
  )
}
