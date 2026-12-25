import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { PlayerView } from '@hollowtide/contracts'
import { doorOf, isOpen } from './doors'
import { LockedPage } from './LockedPage'

const BEACH = '/cove'

// Stands in front of every page
export function Doorway({ player: { journey }, children }: { player: PlayerView; children: ReactNode }) {
  const door = doorOf(useLocation().pathname)
  if (door === 'open' || isOpen(door, journey.open)) return children
  // Until the harbour opens, home is the beach
  if (door === 'harbour') return <Navigate to={BEACH} replace />
  return <LockedPage key={door} feature={door} journey={journey} />
}
