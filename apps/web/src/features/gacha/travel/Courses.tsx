import { SPOTS } from './charted'

const ROUTE = [SPOTS.glade, SPOTS.stair, SPOTS.orrery]

// Stitched from hollow to hollow, on a sheet of 100 by 100
export const Courses = () => (
  <svg className="hollow-courses" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
    <polyline points={ROUTE.map((spot) => spot.join(',')).join(' ')} />
  </svg>
)
