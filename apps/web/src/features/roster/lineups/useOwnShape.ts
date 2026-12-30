import { useState } from 'react'
import type { Scouting } from '../crew/useScout'
import { shiftOf, type Axes } from './axes'

export interface OwnShape { axes?: Axes; before?: Axes; shift: string | null }

// The shape of the team at hand, and what the last change did to it
export function useOwnShape({ report, stale }: Pick<Scouting, 'report' | 'stale'>, team: readonly string[]): OwnShape {
  const [seen, setSeen] = useState<{ team: string; axes?: Axes; before?: Axes }>({ team: '' })
  const [now, axes] = [team.join(), team.length ? report?.axes : undefined]
  if (!stale && axes && axes !== seen.axes) setSeen({ team: now, axes, before: seen.team === now ? seen.before : seen.axes })
  if (!team.length && seen.axes) setSeen({ team: '' })
  return { axes: seen.axes, before: seen.before, shift: seen.axes && seen.before ? shiftOf(seen.before, seen.axes) : null }
}
