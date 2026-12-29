import type { MillWorkerView } from '@hollowtide/contracts'

export function shareOf({ startedAt, endsAt, ready }: Pick<MillWorkerView, 'startedAt' | 'endsAt' | 'ready'>, now: number): number {
  if (ready) return 1
  const [from, to] = [Date.parse(startedAt), Date.parse(endsAt)]
  return Math.max(0, Math.min(1, (now - from) / Math.max(1, to - from)))
}
