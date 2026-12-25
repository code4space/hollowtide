import type { ExpeditionView, Wind } from '@hollowtide/contracts'
import type { Trail } from './geometry'

export type TrailState = 'open' | 'shut' | 'walked' | 'plain'
export const holds = ({ wind }: Trail, now: Wind | null | undefined) => !wind || !now || wind === now

export function trailState(trail: Trail, expedition: ExpeditionView | null): TrailState {
  if (!holds(trail, expedition?.wind)) return 'shut'
  const here = expedition?.nodeId
  const next = here === trail.ends[0] ? trail.ends[1] : here === trail.ends[1] ? trail.ends[0] : null
  if (next && expedition!.moves.includes(next)) return 'open'
  if (next && expedition!.blocked.some(({ nodeId }) => nodeId === next)) return 'shut'
  return trail.walked ? 'walked' : 'plain'
}
