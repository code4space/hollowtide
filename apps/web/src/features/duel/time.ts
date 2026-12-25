export const momentAfter = (from: number, duration: number) => new Date(from + duration).toISOString()

export function formatWait(duration: number): string {
  const seconds = Math.max(0, Math.floor(duration / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// Rounded up, so zero means over
export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000))
