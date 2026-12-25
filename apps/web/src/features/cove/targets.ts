import type { Point } from './land'

export type TargetKind = 'spot' | 'landmark' | 'sign' | 'shelf' | 'stall' | 'toy' | 'familiar' | 'stranger' | 'tide'
export interface Target {
  id: string
  kind: TargetKind
  name: string
  verb: string
  x: number
  y: number
  // Where the drifter stands to do it
  stand: Point
  reach: number
  // Nothing new here today
  done?: boolean
}

// What matters more wins from a little further off
export const PULL: Record<TargetKind, number> = { stranger: 26, tide: 24, landmark: 20, stall: 18, spot: 16, familiar: 8, shelf: 8, sign: 6, toy: 0 }
const [KEEP, FACING, DONE] = [10, 7, 12]
const far = ([ax, ay]: Point, x: number, y: number) => Math.hypot(ax - x, (ay - y) * 1.3)

// The one thing Enter answers to
export function pickTarget(targets: readonly Target[], at: Point, side: number, current: string | null = null): Target | null {
  let best: Target | null = null
  let least = Infinity
  for (const target of targets) {
    const gap = Math.min(far(at, target.x, target.y), far(at, ...target.stand))
    if (gap > target.reach + (target.id === current ? KEEP : 0)) continue
    const ahead = Math.sign(target.x - at[0]) === side
    const score = gap - PULL[target.kind] - (target.id === current ? KEEP : 0) - (ahead ? FACING : 0) + (target.done ? DONE : 0)
    if (score < least) [best, least] = [target, score]
  }
  return best
}

const [HALF, TALL] = [30, 70]
// What a finger landed on, things in front first
export function hitTarget(targets: readonly Target[], [x, y]: Point): Target | null {
  const hits = targets.filter((target) => {
    const [half, tall] = target.kind === 'familiar' || target.kind === 'stranger' ? [HALF, TALL] : [34, 52]
    return Math.abs(x - target.x) < half && y > target.y - tall && y < target.y + 14
  })
  return hits.sort((a, b) => PULL[b.kind] - PULL[a.kind] || b.y - a.y)[0] ?? null
}
