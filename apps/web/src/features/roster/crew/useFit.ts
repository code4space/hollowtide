import { useMediaQuery } from '../../../lib/useMediaQuery'
import type { Fit } from './crewContext'

// Team, shelves and dossier side by side, then team on top, then a sheet for thumbs
export function useFit(): Fit {
  const wide = useMediaQuery('(min-width: 1280px)')
  const middle = useMediaQuery('(min-width: 900px)')
  return wide ? 'wide' : middle ? 'middle' : 'narrow'
}
