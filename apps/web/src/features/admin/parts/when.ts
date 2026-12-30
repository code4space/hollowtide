const STEPS: [limit: number, unit: Intl.RelativeTimeFormatUnit, seconds: number][] = [
  [60, 'second', 1], [3600, 'minute', 60], [86_400, 'hour', 3600], [2_592_000, 'day', 86_400], [31_536_000, 'month', 2_592_000], [Infinity, 'year', 31_536_000],
]
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const full = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export function ago(at: string, now = Date.now()): string {
  const seconds = Math.round((new Date(at).getTime() - now) / 1000)
  if (Math.abs(seconds) < 45) return 'just now'
  const [, unit, size] = STEPS.find(([limit]) => Math.abs(seconds) < limit)!
  return relative.format(Math.round(seconds / size), unit)
}
export const exactly = (at: string) => full.format(new Date(at))
export const dayOf = (day: string) => short.format(new Date(`${day}T12:00:00`))
