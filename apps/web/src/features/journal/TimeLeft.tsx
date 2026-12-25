import { useEffect, useRef } from 'react'
import { formatCountdown, useNow } from './time'

export function TimeLeft({ label, endsAt, onEnd }: { label: string; endsAt: string; onEnd?: () => void }) {
  const now = useNow()
  const ended = Date.parse(endsAt) <= now
  const reported = useRef<string | null>(null)

  // Ask the server once per deadline
  useEffect(() => {
    if (!ended || reported.current === endsAt) return
    reported.current = endsAt
    onEnd?.()
  }, [ended, endsAt, onEnd])

  return (
    <p className="countdown" data-testid="countdown">
      {label} <time className="num" dateTime={endsAt}>{formatCountdown(endsAt, now)}</time>
    </p>
  )
}
