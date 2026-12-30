import type { TideId } from '@hollowtide/contracts'
import { wishes } from '../hub/scene/useStage'
import type { Point } from './land'

const EVENTS: readonly string[] = ['lanternNight', 'gullRaid', 'fogBell', 'marketDay', 'fallingStars'] satisfies TideId[]

// Only while developing: ?hour=21&event=fogBell&at=1500,380, or event=none
export function coveWishes(): { event: TideId | 'none' | null; at: Point | null; tideBack: boolean | null } {
  const query = new URLSearchParams(import.meta.env.DEV ? window.location.search : '')
  const event = query.get('event')
  const [x, y] = (query.get('at') ?? '').split(',').map(Number)
  return { event: event === 'none' || (event && EVENTS.includes(event)) ? (event as TideId | 'none') : null, at: x && y ? [x, y] : null, tideBack: wishes().tide }
}
