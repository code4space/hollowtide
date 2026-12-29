const HOUR = 3_600_000
const HALF = HOUR / 2

// Rounded like somebody who looks at the sun, not at a clock
export function backIn(until: string, now: number): string {
  const left = Date.parse(until) - now
  if (left <= 0) return 'any moment'
  if (left < HALF) return 'less than half an hour'
  if (left < HOUR) return 'less than an hour'
  const hours = Math.round(left / HOUR)
  return hours === 1 ? 'about an hour' : `about ${hours} hours`
}
export const isAway = ({ awayUntil }: { awayUntil: string | null }) => awayUntil !== null
